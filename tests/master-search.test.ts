import test from "node:test";
import assert from "node:assert/strict";
import { fixture } from "./helpers/order-tracking-fixture";
import { id, actor, issueSession } from "../apps/web/lib/auth";
import { adminSearch } from "../apps/web/lib/master-search";
test("MSR29-MATCH: exact/partial references, public customer IDs, multi-word names, email and national/international phone formats find the correct records", async () => {
  const f = await fixture();
  try {
    await f.db.query(
      "UPDATE users SET name='Ada Nwosu',email='ada.search@example.test',contact_phone='+2348031234567' WHERE id=$1",
      [f.actors.customer.id],
    );
    const o = await f.make();
    const customer = (
      await f.db.query("SELECT public_customer_id FROM users WHERE id=$1", [
        f.actors.customer.id,
      ])
    ).rows[0];
    for (const q of [
      o.reference,
      o.reference.slice(-8),
      o.reference.replaceAll("-", ""),
    ]) {
      const r = await f.call("owner", "admin.search", { q });
      assert.equal(r.results[0].id, o.id);
      assert.equal(r.results[0].href, "/admin/orders?orderId=" + o.id);
    }
    for (const q of [
      customer.public_customer_id,
      customer.public_customer_id.replaceAll("-", ""),
      "Ada Nwosu",
      "nwosu ada",
      "ada.search@example.test",
      "0803 123 4567",
      "+2348031234567",
    ]) {
      const r = await f.call("owner", "admin.search", { q });
      assert(
        r.results.some(
          (x: any) => x.type === "Customer" && x.id === f.actors.customer.id,
        ),
        q,
      );
    }
    const narrow = await f.call("owner", "admin.search", {
      q: "customer: Ada",
    });
    assert(
      narrow.results.length &&
        narrow.results.every((x: any) => x.type === "Customer"),
    );
    assert(
      narrow.results[0].href.includes("customerId=" + f.actors.customer.id),
    );
  } finally {
    await f.db.close?.();
  }
});
test("MSR29-PAGES: rank exact ahead of partial, use one global stable page and do not invent more results from mixed categories", async () => {
  const f = await fixture();
  try {
    for (let i = 0; i < 12; i++)
      await f.db.query(
        "INSERT INTO users(id,name,email,password_hash,role,branch_id) SELECT $1,$2,$3,password_hash,'customer','lagos' FROM users WHERE id=$4",
        [
          id(),
          i === 11 ? "Zara" : "Zara person " + String(i).padStart(2, "0"),
          "zara" + i + "@search.test",
          f.actors.customer.id,
        ],
      );
    const a = await f.call("owner", "admin.search", { q: "customer: zara" }),
      b = await f.call("owner", "admin.search", {
        q: "customer: zara",
        page: 2,
      });
    assert.equal(a.results[0].label, "Zara");
    assert.equal(a.results.length, 10);
    assert(a.mayHaveMore);
    assert.equal(b.results.length, 2);
    assert.equal(b.mayHaveMore, false);
    assert.equal(
      new Set([...a.results, ...b.results].map((x: any) => x.id)).size,
      12,
    );
    const calls: string[] = [];
    const user = await actor(f.db, f.actors.owner.token);
    await adminSearch(
      {
        query: async (q, p) => {
          calls.push(q);
          return f.db.query(q, p);
        },
        exec: (q) => f.db.exec(q),
      },
      user,
      { q: "Zara" },
    );
    assert.equal(calls.length, 2);
    assert(calls.every((q) => /^SELECT/i.test(q.trim())));
  } finally {
    await f.db.close?.();
  }
});
test("MSR29-SECURITY: current role, inactive/foreign branch and revoked menus govern results/shortcuts; wildcard injection is literal and forged scope is rejected", async () => {
  const f = await fixture();
  try {
    await assert.rejects(
      () => f.call("customer", "admin.search", { q: "Ada" }),
      { status: 403 },
    );
    await assert.rejects(() =>
      f.call("owner", "admin.search", { q: "Ada", branchId: "foreign" }),
    );
    await f.db.query(
      "INSERT INTO branches(id,name) VALUES('search-foreign','Search foreign')",
    );
    const uid = id();
    await f.db.query(
      "INSERT INTO users(id,name,email,password_hash,role,branch_id) SELECT $1,'SECRET FOREIGN PERSON',$2,password_hash,'customer','search-foreign' FROM users WHERE id=$3",
      [uid, uid + "@search.test", f.actors.customer.id],
    );
    assert.equal(
      (await f.call("dispatcher", "admin.search", { q: "SECRET FOREIGN" }))
        .results.length,
      0,
    );
    assert(
      (
        await f.call("owner", "admin.search", { q: "SECRET FOREIGN" })
      ).results.some((r: any) => r.id === uid),
    );
    const user = await actor(f.db, f.actors.owner.token);
    user.privilege_overrides = {
      "customers.view": "deny",
      "orders.view": "deny",
    };
    const hidden = await adminSearch(f.db, user, { q: "customer" });
    assert(
      hidden.results.every((r: any) => !["Customer", "Order"].includes(r.type)),
    );
    assert(
      !hidden.shortcuts.some(
        (r: any) => r.id === "customers" || r.id === "orders",
      ),
    );
    for (const q of ["%_", "' OR true --", "\\%"])
      assert.equal(
        (await f.call("owner", "admin.search", { q })).results.length,
        0,
      );
    await assert.rejects(() =>
      f.call("owner", "admin.search", { q: "staff: x" }),
    );
    await f.db.query("UPDATE branches SET active=false WHERE id='lagos'");
    await assert.rejects(
      () => f.call("dispatcher", "admin.search", { q: "driver" }),
      { status: 403 },
    );
  } finally {
    await f.db.close?.();
  }
});
test("MSR29-NAV: permitted task synonyms open daily delivery and specific Settings; service links retain compound branch identity", async () => {
  const f = await fixture();
  try {
    for (const [q, target] of [
      ["start day", "deliveries"],
      ["gas price", "settings"],
      ["gas stock", "inventory"],
    ]) {
      const r = await f.call("owner", "admin.search", { q });
      assert(r.shortcuts.some((s: any) => s.id === target));
    }
    const r = await f.call("inventory", "admin.search", { q: "staff" });
    assert(!r.shortcuts.some((x: any) => x.id === "staff"));
    await f.db.exec(
      "INSERT INTO branches(id,name) VALUES('search-services','Other service branch'); INSERT INTO service_catalogue(id,branch_id,name,config) VALUES('search-service','lagos','Gas search service','{}'),('search-service','search-services','Gas search service','{}')",
    );
    await f.db.query("UPDATE products SET sku='MSR-HOSE' WHERE id='hose'");
    const products = await f.call("owner", "admin.search", {
      q: "product: MSR-HOSE",
    });
    assert(
      products.results.some(
        (r: any) => r.type === "Product" && r.id === "hose",
      ),
    );
    for (const p of products.results)
      assert(
        p.href.includes("productId=hose") &&
          p.href.includes("branchId=" + p.branch_id),
      );
    const services = await f.call("owner", "admin.search", {
      q: "service: gas",
    });
    assert(
      services.results.filter((r: any) => r.id === "search-service").length ===
        2,
    );
    for (const row of services.results) {
      assert.equal(row.type, "Service");
      assert(row.href.includes("serviceId=" + encodeURIComponent(row.id)));
      assert(
        row.href.includes("branchId=" + encodeURIComponent(row.branch_id)),
      );
    }
  } finally {
    await f.db.close?.();
  }
});
