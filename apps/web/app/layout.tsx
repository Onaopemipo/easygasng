import { themeColours } from "../../../packages/design-system/colours";
import "./record-details.css";
import { AppDialogProvider } from "../components/app-dialog";
import GoogleAnalytics from "../components/google-analytics";
import { analyticsSettings } from "../../../packages/business-rules/src/analytics";
import { cookies } from "next/headers";
import { Suspense } from "react";
import { ThemeProvider } from "../components/theme-provider";
import { themeBootstrapFor } from "../../../packages/business-rules/src/theme";
import type { Metadata, Viewport } from "next";
import "./globals.css";
import "./theme.css";
import "./product-ui.css";
import "./homepage.css";
import "./gas-order.css";
import "./service-details.css";
import "./easyrewards.css";
import "./public-width.css";
import "./customer-introduction.css";
import "./admin-compact.css";
import "./auth.css";
import "./saas-ui.css";
import "./simple-settings.css";
import "./form-polish.css";
import "./aurora.css";
import "./auth-access.css";
import "./colours.generated.css";
import "./colours.css";
import "./browser-accessibility.css";


export const viewport: Viewport = { width: "device-width", initialScale: 1, viewportFit: "cover" };
export const metadata: Metadata = {
  ...(process.env.EASYGAS_CLIENT_DEMO === "true"
    ? { robots: { index: false, follow: false } }
    : {}),
  title: {
    default: "EasyGas Energy Solutions | More Cooking, Less Worry.",
    template: "%s | EasyGas",
  },
  description:
    "Cooking gas, cylinders and kitchen essentials. A simpler way to keep your kitchen cooking with EasyGas Energy Solutions.",
};
export default async function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const themeEnabled = process.env.EASYGAS_DARK_MODE !== "false";
  const analytics = analyticsSettings(process.env);
  const anonymous = !(await cookies()).has("easygas_session");
  return (
    <html lang="en-NG" data-scroll-behavior="smooth" suppressHydrationWarning>
      <head>
        <meta id="easygas-theme-colour" name="theme-color" content={themeColours.light.background} />
        <script
          dangerouslySetInnerHTML={{ __html: themeBootstrapFor(themeEnabled) + `;(()=>{var m=document.getElementById("easygas-theme-colour");if(m)m.content=${JSON.stringify({light:themeColours.light.background,dark:themeColours.dark.background})}[document.documentElement.dataset.theme]||${JSON.stringify(themeColours.light.background)}})()` }}
        />
      </head>
      <body>
        {process.env.EASYGAS_CLIENT_DEMO === "true" && (
          <aside
            role="note"
            className="client-demo-notice"
            style={{
              position: "fixed",
              bottom: 8,
              left: 8,
              right: 8,
              zIndex: 1000,
              pointerEvents: "none",
              textAlign: "center",
              padding: "6px 12px",
              background: "var(--eg-warning-background)",
              color: "var(--eg-warning)",
              border: "1px solid var(--eg-warning-border)",
              borderRadius: 8,
              fontSize: 15,
              boxShadow: "0 2px 8px var(--eg-shadow)",
            }}
          >
            Client demo · Synthetic test data · No real orders, payments or
            messages
          </aside>
        )}
        <ThemeProvider enabled={themeEnabled}>{children}<AppDialogProvider /></ThemeProvider>
        <Suspense fallback={null}>
          <GoogleAnalytics enabled={analytics.enabled && anonymous} demo={process.env.EASYGAS_CLIENT_DEMO === "true"} />
        </Suspense>
      </body>
    </html>
  );
}
