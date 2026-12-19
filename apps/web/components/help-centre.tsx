import type { ReactNode } from "react";
import { ArrowRight, Clock, Headphones, MapPin, MessageCircle, Package, Plus, ShieldCheck } from "lucide-react";
import Link from "./workspace-link";
import styles from "./help-centre.module.css";

/** Presentation only. The caller owns authentication, request state and submission. */
export function HelpCentre({ faqs, contacts, supportAction, notice, hours, children }: {
  faqs: string[][];
  contacts: ReactNode;
  supportAction: ReactNode;
  notice: ReactNode;
  hours?: string;
  children: ReactNode;
}) {
  return (
    <div className={`container page ${styles.page}`}>
      <header className={styles.hero}>
        <span className={styles.eyebrow}><span className={styles.heroIcon}><Headphones size={17} aria-hidden="true" /></span> HERE TO HELP</span>
        <h1>A question? Let’s sort it out.</h1>
        <p>Find an answer, or send your support request from your account.</p>
      </header>
      <div className={styles.layout}>
        <div className={styles.main}>
          <section className={styles.panel} aria-labelledby="help-faq-heading">
            <div className={styles.panelHeading}>
              <div><span className={styles.kicker}>THE ESSENTIALS</span><h2 id="help-faq-heading">Frequently asked questions</h2></div>
              <span className={styles.count} aria-label={`${faqs.length} questions`}>{faqs.length}</span>
            </div>
            <div className={styles.faqs}>
              {faqs.map(([question, answer], index) => (
                <details className={styles.faq} key={question}>
                  <summary><span className={styles.faqNumber} aria-hidden="true">{String(index + 1).padStart(2, "0")}</span><span>{question}</span><Plus size={18} aria-hidden="true" /></summary>
                  <p>{answer}</p>
                </details>
              ))}
            </div>
          </section>
          <section className={`${styles.panel} ${styles.contact}`} aria-labelledby="help-contact-heading">
            <div className={styles.contactHeading}><span className={styles.smallIcon}><MessageCircle size={20} aria-hidden="true" /></span><div><h2 id="help-contact-heading">Contact EasyGas</h2><p>Choose the way that works for you.</p></div></div>
            {contacts}
          </section>
        </div>
        <aside className={styles.sidebar} aria-label="Support options">
          <section className={styles.support} aria-labelledby="help-support-heading">
            <div className={styles.supportTop}><span className={styles.supportIcon}><Headphones size={26} aria-hidden="true" /></span><span>PERSONAL SUPPORT</span></div>
            <h2 id="help-support-heading">Talk to our team</h2>
            <p>Send a request from your account and keep the conversation in one place.</p>
            {notice}
            <div className={styles.action}>{supportAction}</div>
            <div className={styles.supportNote}><ShieldCheck size={16} aria-hidden="true" /><span>Your requests stay linked to your account.</span></div>
          </section>
          <nav className={`${styles.panel} ${styles.shortcuts}`} aria-label="Help shortcuts">
            <span className={styles.kicker}>QUICK LINKS</span>
            <Link href="/track"><span className={styles.smallIcon}><Package size={19} aria-hidden="true" /></span><span><strong>Track an order</strong><small>Check your delivery progress</small></span><ArrowRight size={17} aria-hidden="true" /></Link>
            <Link href="/support"><span className={styles.smallIcon}><MessageCircle size={19} aria-hidden="true" /></span><span><strong>Your conversations</strong><small>Follow up on a support request</small></span><ArrowRight size={17} aria-hidden="true" /></Link>
            <Link href="/delivery"><span className={styles.smallIcon}><MapPin size={19} aria-hidden="true" /></span><span><strong>Delivery information</strong><small>View areas and delivery details</small></span><ArrowRight size={17} aria-hidden="true" /></Link>
          </nav>
          {hours && <div className={styles.hours}><Clock size={18} aria-hidden="true" /><div><span>Operating hours</span><strong>{hours}</strong></div></div>}
        </aside>
      </div>
      {children}
    </div>
  );
}
