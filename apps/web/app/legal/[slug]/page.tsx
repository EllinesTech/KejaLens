import React from 'react';
import { notFound } from 'next/navigation';
import type { Metadata } from 'next';
import { Navbar } from '../../../components/layout/Navbar';
import { Footer } from '../../../components/layout/Footer';
import {
  COMPANY_INFO,
  BUSINESS_NAME,
  TRADING_NAME,
  BUSINESS_REG_NUMBER,
  DIRECTOR_NAME,
  REGISTERED_ADDRESS,
  PO_BOX,
} from '../../../lib/company-info';

// ─── Constants ───────────────────────────────────────────────────────────────

const EFFECTIVE_DATE = '1 January 2025';
const VERSION = 'v1.0';
const OPERATING_ENTITY = 'KejaLens Limited, incorporated in Kenya';

// ─── Slug definitions ─────────────────────────────────────────────────────────

type LegalSlug =
  | 'terms-of-service'
  | 'privacy-policy'
  | 'cookie-policy'
  | 'listing-policy'
  | 'property-verification-policy'
  | 'anti-fraud-policy'
  | 'payments-and-refunds-policy'
  | 'complaints-and-disputes-policy'
  | 'agent-terms'
  | 'property-owner-terms'
  | 'developer-terms';

const SLUGS: LegalSlug[] = [
  'terms-of-service',
  'privacy-policy',
  'cookie-policy',
  'listing-policy',
  'property-verification-policy',
  'anti-fraud-policy',
  'payments-and-refunds-policy',
  'complaints-and-disputes-policy',
  'agent-terms',
  'property-owner-terms',
  'developer-terms',
];

// ─── Page metadata map ───────────────────────────────────────────────────────

const PAGE_META: Record<LegalSlug, { title: string; description: string }> = {
  'terms-of-service': {
    title: 'Terms of Service',
    description:
      'Terms of Service governing use of the KejaLens property marketplace in Kenya.',
  },
  'privacy-policy': {
    title: 'Privacy Policy',
    description:
      'How KejaLens collects, processes, and protects your personal data under the Data Protection Act 2019.',
  },
  'cookie-policy': {
    title: 'Cookie Policy',
    description: 'How KejaLens uses cookies and similar tracking technologies.',
  },
  'listing-policy': {
    title: 'Listing Policy',
    description: 'Standards and rules for property listings on KejaLens.',
  },
  'property-verification-policy': {
    title: 'Property Verification Policy',
    description: 'How KejaLens verifies property listings and what verification means.',
  },
  'anti-fraud-policy': {
    title: 'Anti-Fraud Policy',
    description: 'How KejaLens detects, prevents, and responds to fraud on the platform.',
  },
  'payments-and-refunds-policy': {
    title: 'Payments and Refunds Policy',
    description: 'Subscription pricing, payment methods, and refund terms for KejaLens.',
  },
  'complaints-and-disputes-policy': {
    title: 'Complaints and Disputes Policy',
    description: 'How to raise a complaint or dispute with KejaLens.',
  },
  'agent-terms': {
    title: 'Agent Terms',
    description: 'Additional terms for licensed estate agents using KejaLens.',
  },
  'property-owner-terms': {
    title: 'Property Owner Terms',
    description: 'Additional terms for property owners listing on KejaLens.',
  },
  'developer-terms': {
    title: 'Developer Terms',
    description: 'Additional terms for property developers and off-plan projects on KejaLens.',
  },
};

// ─── Static params ───────────────────────────────────────────────────────────

export function generateStaticParams(): { slug: string }[] {
  return SLUGS.map((slug) => ({ slug }));
}

// Force static rendering — reconsent query param is read client-side.
export const dynamic = 'force-static';

// ─── Metadata ────────────────────────────────────────────────────────────────

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const meta = PAGE_META[slug as LegalSlug];
  if (!meta) return { title: 'Legal | KejaLens' };
  return {
    title: `${meta.title} | KejaLens`,
    description: meta.description,
  };
}

// ─── Page content components ─────────────────────────────────────────────────

function TermsOfServiceContent() {
  return (
    <article className="space-y-8 text-gray-800 text-sm leading-relaxed">
      <section>
        <h2 className="text-xl font-bold text-[#1B5E3B] border-l-4 border-[#1B5E3B] pl-4 mb-4">
          1. Acceptance of Terms
        </h2>
        <p>
          By accessing or using the KejaLens platform (&ldquo;Platform&rdquo;), you agree to be
          bound by these Terms of Service (&ldquo;Terms&rdquo;). The Platform is operated by{' '}
          <strong>{OPERATING_ENTITY}</strong> (trading as {TRADING_NAME}, registration number{' '}
          {BUSINESS_REG_NUMBER}). If you do not agree to these Terms, you must not use the
          Platform.
        </p>
        <p className="mt-3">
          These Terms are governed by the laws of the Republic of Kenya and are subject to the
          jurisdiction of the Kenyan courts. They should be read together with our Privacy Policy,
          Cookie Policy, and any additional terms applicable to your user role.
        </p>
      </section>

      <section>
        <h2 className="text-xl font-bold text-[#1B5E3B] border-l-4 border-[#1B5E3B] pl-4 mb-4">
          2. Platform Description and Eligibility
        </h2>
        <p>
          KejaLens is an online property advertising marketplace enabling property owners, estate
          agents, and developers to advertise residential and commercial properties for rent, sale,
          short stay, land, and development across Kenya. KejaLens is a platform intermediary — it
          is not an estate agent, does not hold deposits, and is not a party to any transaction
          arising from use of the Platform.
        </p>
        <p className="mt-3">
          To use the Platform, you must be at least 18 years of age and legally capable of
          entering binding contracts under Kenyan law. By registering, you confirm that the
          information you provide is accurate, current, and complete, and that you will maintain
          it in that condition.
        </p>
        <p className="mt-3">
          We reserve the right to suspend or terminate accounts where registration information is
          found to be false, misleading, or incomplete. Accounts found to be operated by persons
          under 18 will be closed without notice.
        </p>
      </section>

      <section>
        <h2 className="text-xl font-bold text-[#1B5E3B] border-l-4 border-[#1B5E3B] pl-4 mb-4">
          3. User Obligations and Prohibited Conduct
        </h2>
        <p>Users must comply with all applicable Kenyan laws, including the{' '}
          <em>Computer Misuse and Cybercrimes Act 2018</em>, the{' '}
          <em>Consumer Protection Act 2012</em>, and the{' '}
          <em>Estate Agents Act Cap 533</em> (where applicable). The following conduct is strictly
          prohibited: posting fake, duplicate, or misleading property listings; advertising
          properties without ownership or written authority; impersonating any person or entity;
          soliciting advance fees or deposits outside a formal contract; and using automated
          tools or bots to access the Platform without prior written consent.
        </p>
        <p className="mt-3">
          Violations may result in immediate account suspension or termination, removal of
          listings, and referral to the relevant Kenyan authorities. KejaLens cooperates fully
          with law enforcement agencies in investigations of suspected fraud, impersonation,
          and other criminal conduct occurring through the Platform.
        </p>
      </section>

      <section>
        <h2 className="text-xl font-bold text-[#1B5E3B] border-l-4 border-[#1B5E3B] pl-4 mb-4">
          4. Subscriptions, Payments, and Refunds
        </h2>
        <p>
          Access to certain Platform features requires a paid subscription. All subscription
          prices are stated in Kenyan Shillings (KES) and are inclusive of any applicable taxes.
          Payment must be made in full before a subscription is activated. KejaLens does not
          currently operate automatic renewal; users must renew manually before their subscription
          expires.
        </p>
        <p className="mt-3">
          Refund requests must be submitted within 7 days of purchase. No refund is available
          where a listing has been published and made visible on the Platform. Full refund terms
          are set out in the Payments and Refunds Policy. KejaLens reserves the right to adjust
          subscription pricing with 30 days&apos; notice; active subscriptions will not be
          affected during their current term.
        </p>
      </section>

      <section>
        <h2 className="text-xl font-bold text-[#1B5E3B] border-l-4 border-[#1B5E3B] pl-4 mb-4">
          5. Limitation of Liability and Governing Law
        </h2>
        <p>
          To the maximum extent permitted by the <em>Consumer Protection Act 2012</em> and other
          applicable Kenyan law, KejaLens is not liable for indirect, special, or consequential
          loss arising from use of the Platform, or from reliance on listing information provided
          by third-party advertisers. Users are strongly advised to independently verify property
          ownership, title, and any encumbrances before entering into any transaction.
        </p>
        <p className="mt-3">
          These Terms are governed by the laws of the Republic of Kenya. Any dispute arising from
          or in connection with these Terms shall be subject to the exclusive jurisdiction of the
          courts of Kenya. We may update these Terms from time to time; material changes will be
          notified by email or prominent platform notice at least 30 days before they take effect.
          Continued use of the Platform after a change takes effect constitutes acceptance of the
          revised Terms.
        </p>
      </section>
    </article>
  );
}

function PrivacyPolicyContent() {
  return (
    <article className="space-y-8 text-gray-800 text-sm leading-relaxed">
      {/* Task 19.6: Data protection contact */}
      <div className="rounded-xl border border-blue-200 bg-blue-50 p-5">
        <p className="text-sm font-semibold text-blue-800 mb-1">Data Protection Contact</p>
        <p className="text-sm text-blue-700">
          <strong>Email:</strong>{' '}
          <a href="mailto:privacy@kejalens.co.ke" className="underline">
            privacy@kejalens.co.ke
          </a>
          . You may also contact the{' '}
          <strong>Office of the Data Protection Commissioner of Kenya</strong> at{' '}
          <a
            href="https://www.odpc.go.ke"
            target="_blank"
            rel="noopener noreferrer"
            className="underline"
          >
            www.odpc.go.ke
          </a>
          .
        </p>
      </div>

      <section>
        <h2 className="text-xl font-bold text-[#1B5E3B] border-l-4 border-[#1B5E3B] pl-4 mb-4">
          1. Data Controller
        </h2>
        <p>
          <strong>{OPERATING_ENTITY}</strong> (trading as {TRADING_NAME}, registration number{' '}
          {BUSINESS_REG_NUMBER}) is the data controller for all personal data processed through
          the KejaLens platform, as defined under the{' '}
          <em>Data Protection Act 2019</em> (Act No. 24 of 2019) and consistent with the right
          to privacy under <em>Constitution of Kenya 2010</em>, Article 31.
        </p>
        <p className="mt-3">
          For all data protection enquiries, subject access requests, or complaints, contact us
          at{' '}
          <a href="mailto:privacy@kejalens.co.ke" className="text-[#1B5E3B] underline">
            privacy@kejalens.co.ke
          </a>
          .
        </p>
      </section>

      <section>
        <h2 className="text-xl font-bold text-[#1B5E3B] border-l-4 border-[#1B5E3B] pl-4 mb-4">
          2. Data We Collect
        </h2>
        <p>
          We collect personal data you provide during registration (name, email address, phone
          number, password hash), data you submit when creating listings (property address,
          description, pricing, images, advertiser contact details), and data generated through
          your use of the Platform (search queries, saved searches, enquiry history, session and
          device information). We also collect verification documents from advertisers to comply
          with our anti-fraud obligations.
        </p>
        <p className="mt-3">
          All personal data is processed on lawful bases under section 30 of the Data Protection
          Act 2019: contract performance, legal obligation, legitimate interests, or consent.
          Property-hunter profiles — including name, phone, saved searches, budget, and enquiry
          history — are never publicly visible. Advertisers receive your contact details only
          when you explicitly submit an enquiry.
        </p>
      </section>

      <section>
        <h2 className="text-xl font-bold text-[#1B5E3B] border-l-4 border-[#1B5E3B] pl-4 mb-4">
          3. Data Retention and Security
        </h2>
        <p>
          Account data is retained while your account is active and anonymised two years after
          closure. Verification documents are retained for five years from submission to comply
          with anti-fraud obligations, then securely deleted. Enquiry records are retained for
          two years, audit logs for three years, and session data is deleted within 30 days of
          session expiry or revocation.
        </p>
        <p className="mt-3">
          All data in transit is encrypted using TLS (HTTPS). Personal data and verification
          documents are encrypted at rest. Access to personal data is restricted to authorised
          personnel on a need-to-know basis, enforced by role-based access controls. KejaLens
          does not use advertising trackers and does not sell, rent, or trade personal data to
          any third party.
        </p>
      </section>

      <section>
        <h2 className="text-xl font-bold text-[#1B5E3B] border-l-4 border-[#1B5E3B] pl-4 mb-4">
          4. Your Rights Under DPA 2019
        </h2>
        <p>
          Under the Data Protection Act 2019 (sections 26–33), you have the right to access,
          rectify, erase, restrict processing of, and receive a portable copy of your personal
          data. You may also object to processing based on legitimate interests and withdraw any
          consent you have given at any time.
        </p>
        <p className="mt-3">
          To exercise any of these rights, email{' '}
          <a href="mailto:privacy@kejalens.co.ke" className="text-[#1B5E3B] underline">
            privacy@kejalens.co.ke
          </a>{' '}
          with the subject line &ldquo;Data Subject Request&rdquo;. We will acknowledge requests
          within two working days and respond within 30 days. If you are dissatisfied with our
          response, you may lodge a complaint with the{' '}
          <strong>Office of the Data Protection Commissioner of Kenya</strong> at{' '}
          <a
            href="https://www.odpc.go.ke"
            target="_blank"
            rel="noopener noreferrer"
            className="text-[#1B5E3B] underline"
          >
            www.odpc.go.ke
          </a>
          .
        </p>
      </section>

      <section>
        <h2 className="text-xl font-bold text-[#1B5E3B] border-l-4 border-[#1B5E3B] pl-4 mb-4">
          5. Breach Notification and Policy Updates
        </h2>
        <p>
          If we experience a data breach affecting your personal data, we will notify you and the
          Office of the Data Protection Commissioner of Kenya within 72 hours of becoming aware
          of the breach, as required by the Data Protection Act 2019. The notification will
          describe the nature of the breach, the data affected, and the steps taken to mitigate
          the risk.
        </p>
        <p className="mt-3">
          We may update this Privacy Policy from time to time. Material changes will be notified
          by email or by a prominent notice on the Platform at least 30 days before they take
          effect. Where changes affect the basis on which we process your personal data, we will
          seek fresh consent where required.
        </p>
      </section>
    </article>
  );
}

function CookiePolicyContent() {
  return (
    <article className="space-y-8 text-gray-800 text-sm leading-relaxed">
      <section>
        <h2 className="text-xl font-bold text-[#1B5E3B] border-l-4 border-[#1B5E3B] pl-4 mb-4">
          1. What Are Cookies
        </h2>
        <p>
          Cookies are small text files placed on your device when you visit a website. They are
          widely used to make websites work efficiently, to remember your preferences, and to
          provide information to site owners. KejaLens uses cookies and similar technologies
          (such as local storage and session storage) on the Platform in accordance with this
          Cookie Policy and applicable Kenyan law, including the{' '}
          <em>Data Protection Act 2019</em>.
        </p>
        <p className="mt-3">
          We obtain your consent before placing any non-essential cookies on your device. You
          may withdraw consent at any time through the cookie settings panel accessible from
          the footer of every page. Withdrawing consent will not affect any processing carried
          out before the withdrawal.
        </p>
      </section>

      <section>
        <h2 className="text-xl font-bold text-[#1B5E3B] border-l-4 border-[#1B5E3B] pl-4 mb-4">
          2. Categories of Cookies We Use
        </h2>
        <p>
          <strong>Strictly necessary cookies</strong> are required for the Platform to function
          and cannot be disabled. They include session authentication tokens (HttpOnly,
          SameSite=Strict), security tokens, and cookies that remember your cookie consent
          decision. No consent is required for strictly necessary cookies under the Data
          Protection Act 2019.
        </p>
        <p className="mt-3">
          <strong>Functional cookies</strong> remember your preferences (such as language
          settings and recently viewed properties) to improve your experience. These are set
          only with your consent.
        </p>
        <p className="mt-3">
          <strong>Analytics cookies</strong> help us understand how the Platform is used so
          we can improve it. We do not currently use third-party analytics services that track
          users across other websites. Any analytics we deploy are privacy-preserving and
          aggregate-only. We will update this Policy and request fresh consent before deploying
          any additional analytics technologies.
        </p>
      </section>

      <section>
        <h2 className="text-xl font-bold text-[#1B5E3B] border-l-4 border-[#1B5E3B] pl-4 mb-4">
          3. No Advertising or Cross-Site Tracking
        </h2>
        <p>
          KejaLens does not use advertising cookies, social media tracking pixels, or any
          technologies that track your activity across other websites. We do not share browsing
          data with advertising networks or data brokers. This commitment extends to our
          sub-processors: none of our current sub-processors are advertising or tracking
          services.
        </p>
        <p className="mt-3">
          We will not introduce advertising or cross-site tracking without first updating this
          Policy, obtaining fresh consent from affected users, and providing reasonable notice
          of the change.
        </p>
      </section>

      <section>
        <h2 className="text-xl font-bold text-[#1B5E3B] border-l-4 border-[#1B5E3B] pl-4 mb-4">
          4. Managing Your Cookies
        </h2>
        <p>
          You can control and delete cookies through the cookie settings panel on the Platform
          or through your browser settings. Most browsers allow you to block or delete cookies
          entirely; however, disabling strictly necessary cookies will prevent the Platform
          from functioning correctly. Instructions for managing cookies in common browsers are
          available from the browser manufacturer&apos;s support pages.
        </p>
        <p className="mt-3">
          For questions about cookies or to withdraw consent, contact us at{' '}
          <a href={`mailto:${COMPANY_INFO.emails.support}`} className="text-[#1B5E3B] underline">
            {COMPANY_INFO.emails.support}
          </a>
          . This Policy may be updated from time to time; the effective date and version number
          at the top of this page reflect the current version.
        </p>
      </section>
    </article>
  );
}

function ListingPolicyContent() {
  return (
    <article className="space-y-8 text-gray-800 text-sm leading-relaxed">
      <section>
        <h2 className="text-xl font-bold text-[#1B5E3B] border-l-4 border-[#1B5E3B] pl-4 mb-4">
          1. Listing Eligibility and Accuracy
        </h2>
        <p>
          All properties listed on KejaLens must exist as described. Listings must accurately
          represent the property in terms of location, size, condition, amenities, and asking
          price. The advertised price must be the actual asking price — not a teaser figure,
          conditional price, or starting-from price unless that is clearly and prominently stated
          in the listing body.
        </p>
        <p className="mt-3">
          Only the owner of a property or a person holding written authority from the owner may
          advertise that property on KejaLens. Advertisers must be able to demonstrate this
          authority on request. KejaLens reserves the right to request proof of ownership or
          written authority at any time and to remove listings where such proof is not provided
          within a reasonable period.
        </p>
        <p className="mt-3">
          Listings must be updated or removed promptly when the property is let, sold, or
          otherwise no longer available. Maintaining a listing for a property that is no longer
          available constitutes a breach of this Policy and may result in listing removal and
          account suspension.
        </p>
      </section>

      <section>
        <h2 className="text-xl font-bold text-[#1B5E3B] border-l-4 border-[#1B5E3B] pl-4 mb-4">
          2. Photographs and Media Standards
        </h2>
        <p>
          All photographs used in a listing must be actual photographs of the advertised
          property. The use of stock imagery, images taken from other properties, digitally
          altered imagery that misrepresents the property, or AI-generated imagery is strictly
          prohibited. KejaLens may scan or review images at any time and will remove listings
          that use non-compliant images.
        </p>
        <p className="mt-3">
          Photographs must be of reasonable quality, clearly showing the property and its
          condition. At least one exterior photograph is required. Interior photographs must
          accurately represent the current condition of the property; staging that conceals
          defects or structural issues is prohibited.
        </p>
      </section>

      <section>
        <h2 className="text-xl font-bold text-[#1B5E3B] border-l-4 border-[#1B5E3B] pl-4 mb-4">
          3. Prohibited Listing Content
        </h2>
        <p>
          The following are prohibited in any listing: false, misleading, or unverifiable claims
          about the property, its title, its condition, or its location; duplicate listings for
          the same property (each property may have only one active listing at a time); contact
          details that do not belong to the advertiser; pricing that discriminates on grounds
          prohibited under Kenyan law; and any content that violates KejaLens&apos;s Anti-Fraud
          Policy.
        </p>
        <p className="mt-3">
          Listings must not include direct contact details (phone numbers, email addresses,
          WhatsApp links) in the title, description, or images. Contact details are managed
          through the Platform&apos;s contact and enquiry systems to protect both advertisers
          and property hunters from fraud.
        </p>
      </section>

      <section>
        <h2 className="text-xl font-bold text-[#1B5E3B] border-l-4 border-[#1B5E3B] pl-4 mb-4">
          4. Enforcement
        </h2>
        <p>
          KejaLens moderates listings and may remove, suspend, or modify any listing that
          breaches this Policy without prior notice. Advertisers whose listings are removed for
          Policy violations are not entitled to a refund of subscription fees paid. Repeated or
          serious violations will result in account suspension or permanent termination.
        </p>
        <p className="mt-3">
          Advertisers may appeal a listing removal decision by contacting{' '}
          <a href={`mailto:${COMPANY_INFO.emails.support}`} className="text-[#1B5E3B] underline">
            {COMPANY_INFO.emails.support}
          </a>{' '}
          within 14 days of the removal notice. Appeals will be reviewed within five working
          days.
        </p>
      </section>
    </article>
  );
}

function PropertyVerificationPolicyContent() {
  return (
    <article className="space-y-8 text-gray-800 text-sm leading-relaxed">
      {/* Task 19.5: Prominent title-guarantee disclaimer */}
      <div className="rounded-xl border-2 border-amber-400 bg-amber-50 p-5">
        <div className="flex gap-3">
          <span className="text-amber-600 text-xl shrink-0" aria-hidden="true">⚠</span>
          <div>
            <p className="font-bold text-amber-800 mb-1">Important Notice</p>
            <p className="text-sm text-amber-800">
              <strong>
                KejaLens verification does not constitute a title guarantee. Always conduct
                independent due diligence and consult a licensed conveyancer before any property
                transaction.
              </strong>
            </p>
          </div>
        </div>
      </div>

      <section>
        <h2 className="text-xl font-bold text-[#1B5E3B] border-l-4 border-[#1B5E3B] pl-4 mb-4">
          1. What Verification Means
        </h2>
        <p>
          KejaLens operates a voluntary property verification programme under which advertisers
          may submit documents to demonstrate ownership or authority to advertise. A verified
          badge on a listing indicates only that KejaLens has reviewed the documents submitted
          by the advertiser at the time of verification and that those documents appeared
          consistent with the claim of ownership or authority.
        </p>
        <p className="mt-3">
          Verification by KejaLens is an administrative check — not a legal, survey, or title
          investigation. It does not constitute advice on the suitability of any property for
          purchase, tenancy, or investment. It does not confirm that there are no encumbrances,
          charges, caveats, disputes, or other interests affecting the property. All property
          transactions in Kenya involve significant legal rights and obligations under the{' '}
          <em>Land Registration Act 2012</em>, the <em>Land Act 2012</em>, and related
          legislation.
        </p>
      </section>

      <section>
        <h2 className="text-xl font-bold text-[#1B5E3B] border-l-4 border-[#1B5E3B] pl-4 mb-4">
          2. Documents Accepted for Verification
        </h2>
        <p>
          Acceptable verification documents include: a copy of the title deed or certificate of
          lease, a National ID or passport of the registered owner, a letter of authority where
          the advertiser is not the registered owner, and EARB registration certificates for
          professional estate agents. KejaLens may request additional documents at its
          discretion.
        </p>
        <p className="mt-3">
          All verification documents are stored encrypted at rest and are accessible only to
          authorised KejaLens administrators. Documents are never shared with other users or
          publicly indexed. Retained documents are handled in accordance with the Privacy Policy.
        </p>
      </section>

      <section>
        <h2 className="text-xl font-bold text-[#1B5E3B] border-l-4 border-[#1B5E3B] pl-4 mb-4">
          3. Verification Does Not Guarantee Title
        </h2>
        <p>
          A verified badge does not mean that the title to the property is clear, that the
          property is free from encumbrances, or that the transaction will proceed without legal
          complexity. Property buyers and tenants in Kenya should always:
        </p>
        <ul className="list-disc pl-5 mt-2 space-y-1">
          <li>Conduct an official title search at the relevant Land Registry.</li>
          <li>Instruct a licensed conveyancer or advocate to advise on the transaction.</li>
          <li>
            Confirm the identity of the seller or landlord through independent means, such as
            comparing the title deed to a verified National ID.
          </li>
          <li>
            Never pay a deposit or advance fee before contracts have been properly exchanged
            and legal ownership confirmed.
          </li>
        </ul>
        <p className="mt-3">
          KejaLens strongly encourages all users to exercise caution and conduct thorough
          independent due diligence before committing to any property transaction.
        </p>
      </section>

      <section>
        <h2 className="text-xl font-bold text-[#1B5E3B] border-l-4 border-[#1B5E3B] pl-4 mb-4">
          4. Revocation of Verification Status
        </h2>
        <p>
          KejaLens may revoke a listing&apos;s verified status at any time where: documents
          provided are subsequently found to be fraudulent or misrepresentative; the ownership
          of the property changes; the advertiser&apos;s authority to advertise is withdrawn;
          or a fraud report is upheld relating to the listing. Revocation of verified status
          does not automatically result in listing removal, but the listing will no longer
          carry the verified badge.
        </p>
        <p className="mt-3">
          Advertisers whose verified status is revoked may apply for re-verification by
          submitting updated documentation to{' '}
          <a href={`mailto:${COMPANY_INFO.emails.support}`} className="text-[#1B5E3B] underline">
            {COMPANY_INFO.emails.support}
          </a>
          .
        </p>
      </section>
    </article>
  );
}

function AntiFraudPolicyContent() {
  return (
    <article className="space-y-8 text-gray-800 text-sm leading-relaxed">
      <section>
        <h2 className="text-xl font-bold text-[#1B5E3B] border-l-4 border-[#1B5E3B] pl-4 mb-4">
          1. Zero-Tolerance Approach to Fraud
        </h2>
        <p>
          KejaLens operates a zero-tolerance approach to fraud in all forms. Fraudulent activity
          on the Platform includes, but is not limited to: posting listings for properties that
          do not exist or are not available; impersonating property owners, estate agents, or
          KejaLens staff; soliciting deposits or advance payments outside a formal contract
          process; using forged or misrepresentative ownership documents; and operating multiple
          accounts to circumvent suspension or listing limits.
        </p>
        <p className="mt-3">
          KejaLens may deploy automated fraud-detection systems, manual review processes, and
          user reporting tools to identify suspected fraud. All staff with access to user data
          are trained on fraud recognition and are required to escalate suspected fraudulent
          activity immediately.
        </p>
      </section>

      <section>
        <h2 className="text-xl font-bold text-[#1B5E3B] border-l-4 border-[#1B5E3B] pl-4 mb-4">
          2. Reporting Suspected Fraud
        </h2>
        <p>
          Users who suspect fraud should use the in-platform report function available on every
          listing page, or contact our support team at{' '}
          <a href={`mailto:${COMPANY_INFO.emails.support}`} className="text-[#1B5E3B] underline">
            {COMPANY_INFO.emails.support}
          </a>
          . Reports should include as much detail as possible, including the listing URL,
          the nature of the suspected fraud, and any supporting evidence.
        </p>
        <p className="mt-3">
          KejaLens will acknowledge fraud reports within one working day and will investigate
          all reports promptly. Where a report is upheld, the relevant listing and account will
          be suspended pending investigation. KejaLens cooperates fully with the Kenya Police
          Service, the Directorate of Criminal Investigations, and other relevant authorities
          in investigations of fraud.
        </p>
      </section>

      <section>
        <h2 className="text-xl font-bold text-[#1B5E3B] border-l-4 border-[#1B5E3B] pl-4 mb-4">
          3. Consequences of Fraudulent Activity
        </h2>
        <p>
          Where fraudulent activity is confirmed, KejaLens will: immediately suspend or
          permanently terminate the account; remove all associated listings; retain relevant
          evidence for law enforcement purposes; and report the activity to the appropriate
          Kenyan authorities, including the Kenya Police Service and the Communications Authority
          of Kenya. KejaLens reserves the right to pursue civil remedies for any losses caused
          by fraudulent use of the Platform.
        </p>
      </section>

      <section>
        <h2 className="text-xl font-bold text-[#1B5E3B] border-l-4 border-[#1B5E3B] pl-4 mb-4">
          4. User Responsibilities
        </h2>
        <p>
          Users must exercise their own vigilance when using the Platform. KejaLens strongly
          advises all users to: never pay a deposit or advance fee before viewing a property
          in person and verifying the landlord&apos;s or seller&apos;s identity; always insist
          on a formal tenancy agreement or sale agreement before making any payment; conduct
          an official title search before purchasing any property; and report any communication
          or listing that appears suspicious using the in-platform report function. KejaLens
          is not liable for losses arising from fraud perpetrated by third-party users of the
          Platform.
        </p>
        <p className="mt-3">
          For property hunters, please be aware that legitimate landlords and sellers will never
          ask you to pay a deposit before you have viewed the property in person or before a
          formal tenancy or sale agreement has been signed.
        </p>
      </section>
    </article>
  );
}

function PaymentsAndRefundsPolicyContent() {
  return (
    <article className="space-y-8 text-gray-800 text-sm leading-relaxed">
      <section>
        <h2 className="text-xl font-bold text-[#1B5E3B] border-l-4 border-[#1B5E3B] pl-4 mb-4">
          1. Subscription Plans and Pricing
        </h2>
        <p>
          KejaLens offers subscription packages for property advertisers, including property
          owners, estate agents, and developers. Subscription plans grant access to listing
          credits, featured listing entitlements, contact visibility features, and other
          platform benefits. All prices are stated in Kenyan Shillings (KES) and are inclusive
          of any applicable taxes.
        </p>
        <p className="mt-3">
          Subscription details, including plan names, pricing, listing durations, and included
          features, are displayed on the pricing page. KejaLens reserves the right to adjust
          subscription pricing with 30 days&apos; advance notice. Active subscriptions will
          not be re-priced during their current term.
        </p>
      </section>

      <section>
        <h2 className="text-xl font-bold text-[#1B5E3B] border-l-4 border-[#1B5E3B] pl-4 mb-4">
          2. Payment Methods
        </h2>
        <p>
          KejaLens accepts payment via M-Pesa and other methods displayed at checkout. Payment
          must be made in full before a subscription is activated. KejaLens does not currently
          operate automatic renewal; users must renew manually before their subscription expires.
          Listings associated with an expired subscription will be automatically suspended until
          the subscription is renewed.
        </p>
        <p className="mt-3">
          All payment transactions are processed through third-party payment providers. KejaLens
          does not store card details or M-Pesa PIN information. Payment confirmation is issued
          by email upon successful payment. Where a payment fails, the subscription will not
          be activated until payment is confirmed.
        </p>
      </section>

      <section>
        <h2 className="text-xl font-bold text-[#1B5E3B] border-l-4 border-[#1B5E3B] pl-4 mb-4">
          3. Refund Terms
        </h2>
        <p>
          Refund requests must be submitted within <strong>7 calendar days</strong> of the
          original payment date. No refund is available where the subscription has been used
          — that is, where a listing has been published and made visible on the Platform,
          even for a brief period.
        </p>
        <p className="mt-3">
          Eligible refund requests will be processed within 10 working days. Refunds are
          made via the original payment method where technically possible. KejaLens is not
          responsible for delays caused by third-party payment providers. Pro-rata refunds
          for partially used subscriptions are not available.
        </p>
        <p className="mt-3">
          Where a subscription is suspended or terminated by KejaLens due to a Policy
          violation by the advertiser, no refund is payable.
        </p>
      </section>

      <section>
        <h2 className="text-xl font-bold text-[#1B5E3B] border-l-4 border-[#1B5E3B] pl-4 mb-4">
          4. Disputes and Chargebacks
        </h2>
        <p>
          If you believe a charge is incorrect, contact us at{' '}
          <a href={`mailto:${COMPANY_INFO.emails.support}`} className="text-[#1B5E3B] underline">
            {COMPANY_INFO.emails.support}
          </a>{' '}
          before initiating a chargeback with your payment provider. Initiating a chargeback
          without first contacting KejaLens may result in account suspension pending
          investigation. We will respond to all billing disputes within two working days and
          will endeavour to resolve them promptly.
        </p>
      </section>
    </article>
  );
}

function ComplaintsAndDisputesPolicyContent() {
  return (
    <article className="space-y-8 text-gray-800 text-sm leading-relaxed">
      <section>
        <h2 className="text-xl font-bold text-[#1B5E3B] border-l-4 border-[#1B5E3B] pl-4 mb-4">
          1. How to Make a Complaint
        </h2>
        <p>
          KejaLens is committed to handling all complaints promptly, fairly, and transparently.
          If you have a complaint about the Platform, a listing, an advertiser, another user,
          or KejaLens staff, you may submit a complaint by:
        </p>
        <ul className="list-disc pl-5 mt-2 space-y-1">
          <li>
            Using the in-platform support ticket system at{' '}
            <a href="/help" className="text-[#1B5E3B] underline">
              kejalens.ellines.co.ke/help
            </a>
            .
          </li>
          <li>
            Emailing{' '}
            <a href={`mailto:${COMPANY_INFO.emails.support}`} className="text-[#1B5E3B] underline">
              {COMPANY_INFO.emails.support}
            </a>{' '}
            with the subject line &ldquo;Complaint&rdquo;.
          </li>
        </ul>
        <p className="mt-3">
          Please include your account email address, the nature of the complaint, the relevant
          listing or transaction reference if applicable, and any supporting evidence you wish
          to provide. We will acknowledge all complaints within two working days.
        </p>
      </section>

      <section>
        <h2 className="text-xl font-bold text-[#1B5E3B] border-l-4 border-[#1B5E3B] pl-4 mb-4">
          2. Complaint Handling Process
        </h2>
        <p>
          Complaints are handled by KejaLens&apos;s support team and, where necessary, escalated
          to management. We will investigate all complaints impartially, considering the
          information provided by the complainant and any relevant parties. Where a complaint
          relates to a listing, the advertiser concerned will be notified and given an opportunity
          to respond.
        </p>
        <p className="mt-3">
          We aim to resolve all complaints within 10 working days. Where a complaint is complex
          or requires investigation beyond this period, we will notify you of the expected
          timeline and provide regular progress updates. Our final response will set out our
          decision and the reasons for it.
        </p>
      </section>

      <section>
        <h2 className="text-xl font-bold text-[#1B5E3B] border-l-4 border-[#1B5E3B] pl-4 mb-4">
          3. Escalation and External Dispute Resolution
        </h2>
        <p>
          If you are unsatisfied with our final response, you may escalate your complaint by
          writing to management at{' '}
          <a href={`mailto:${COMPANY_INFO.emails.info}`} className="text-[#1B5E3B] underline">
            {COMPANY_INFO.emails.info}
          </a>
          . Management will review the complaint and our handling of it, and issue a final
          decision within 10 working days.
        </p>
        <p className="mt-3">
          Where a complaint relates to data protection or privacy, you may also contact the{' '}
          <strong>Office of the Data Protection Commissioner of Kenya</strong> at{' '}
          <a
            href="https://www.odpc.go.ke"
            target="_blank"
            rel="noopener noreferrer"
            className="text-[#1B5E3B] underline"
          >
            www.odpc.go.ke
          </a>
          . Disputes that cannot be resolved through our complaints process may be referred to
          the courts of Kenya, which have exclusive jurisdiction over matters arising from use
          of the Platform.
        </p>
      </section>

      <section>
        <h2 className="text-xl font-bold text-[#1B5E3B] border-l-4 border-[#1B5E3B] pl-4 mb-4">
          4. Disputes Between Users
        </h2>
        <p>
          KejaLens is a platform intermediary and is not party to any tenancy agreement, sale
          contract, or other transaction between users. Disputes between a property hunter and
          an advertiser — including disputes about deposits, tenancy terms, or property
          condition — are matters between those parties and must be resolved between them or
          through the appropriate Kenyan court or tribunal.
        </p>
        <p className="mt-3">
          Where a dispute between users involves suspected fraud or a breach of KejaLens
          Policies, KejaLens may intervene by suspending accounts or listings pending
          investigation. We will cooperate with law enforcement authorities investigating
          any criminal conduct occurring through the Platform.
        </p>
      </section>
    </article>
  );
}

function AgentTermsContent() {
  return (
    <article className="space-y-8 text-gray-800 text-sm leading-relaxed">
      <section>
        <h2 className="text-xl font-bold text-[#1B5E3B] border-l-4 border-[#1B5E3B] pl-4 mb-4">
          1. EARB Registration Requirement
        </h2>
        <p>
          Professional estate agents who use KejaLens to advertise properties on behalf of
          clients are expected to hold current registration with the{' '}
          <strong>Estate Agents Registration Board (EARB)</strong> as required by the{' '}
          <em>Estate Agents Act, Cap 533 (Kenya)</em>. By registering as an agent on KejaLens,
          you represent that you hold, or are in the process of obtaining, the required EARB
          registration.
        </p>
        <p className="mt-3">
          Where KejaLens offers a PROFESSIONAL_VERIFIED badge for estate agents, you must
          submit your EARB registration certificate as part of the verification process. You
          are responsible for keeping your EARB registration current and for notifying KejaLens
          immediately in the event of any lapse, suspension, or cancellation of your registration.
        </p>
      </section>

      <section>
        <h2 className="text-xl font-bold text-[#1B5E3B] border-l-4 border-[#1B5E3B] pl-4 mb-4">
          2. Client Authority and Disclosure
        </h2>
        <p>
          Agents must hold a current, written mandate from the property owner before advertising
          any property on KejaLens. The mandate must specify the property, the agreed asking
          price or rent, the duration of the mandate, and the agent&apos;s authority to
          advertise. Copies of mandates must be retained and must be made available to KejaLens
          on request.
        </p>
        <p className="mt-3">
          Agents must accurately represent themselves in listings — you must not claim to be the
          property owner if you are not. Listings advertised by agents must clearly indicate
          that the advertiser is acting as an agent. Failure to disclose agency status may
          result in listing removal and account suspension.
        </p>
      </section>

      <section>
        <h2 className="text-xl font-bold text-[#1B5E3B] border-l-4 border-[#1B5E3B] pl-4 mb-4">
          3. Professional Standards and Accountability
        </h2>
        <p>
          Agents using KejaLens are bound by both these Agent Terms and the main Terms of
          Service, the Listing Policy, and all other KejaLens policies. Where the conduct of
          an agent falls short of the standards required by KejaLens or by EARB, KejaLens
          may report the matter to EARB and may suspend or terminate the agent&apos;s account.
        </p>
        <p className="mt-3">
          Agents are responsible for the conduct of any support staff or sub-agents who access
          the Platform using the agent&apos;s account credentials. All users sharing an account
          must comply with KejaLens policies. Agents must not share their login credentials
          with any person outside their immediate office.
        </p>
      </section>

      <section>
        <h2 className="text-xl font-bold text-[#1B5E3B] border-l-4 border-[#1B5E3B] pl-4 mb-4">
          4. Commission and Fee Disclosure
        </h2>
        <p>
          Agents must not misrepresent their fee structure or commission terms to prospective
          clients or property hunters. Where commission is payable by a property hunter (for
          example, a viewing fee or introduction fee), this must be clearly disclosed in the
          listing and must comply with all applicable Kenyan law. KejaLens does not set,
          regulate, or guarantee agent fees.
        </p>
        <p className="mt-3">
          Agents who receive payments from property hunters through the Platform are solely
          responsible for ensuring those payments comply with the <em>Estate Agents Act Cap 533</em>{' '}
          and any other applicable legislation. KejaLens is not a party to any fee arrangement
          between an agent and their client or a property hunter.
        </p>
      </section>
    </article>
  );
}

function PropertyOwnerTermsContent() {
  return (
    <article className="space-y-8 text-gray-800 text-sm leading-relaxed">
      <section>
        <h2 className="text-xl font-bold text-[#1B5E3B] border-l-4 border-[#1B5E3B] pl-4 mb-4">
          1. Ownership and Authority
        </h2>
        <p>
          By advertising a property on KejaLens as a property owner, you confirm that you are
          the registered owner of the property or that you hold written authority from the
          registered owner to advertise and let or sell it. KejaLens may request documentary
          evidence of ownership or authority at any time, including a copy of the title deed
          or certificate of lease, a National ID or passport, and any power of attorney or
          agency mandate where applicable.
        </p>
        <p className="mt-3">
          Where ownership of a property changes during an active listing, you must immediately
          update KejaLens and either transfer or remove the listing. Continuing to advertise
          a property after you no longer have the authority to do so is a breach of these Terms.
        </p>
      </section>

      <section>
        <h2 className="text-xl font-bold text-[#1B5E3B] border-l-4 border-[#1B5E3B] pl-4 mb-4">
          2. Listing Accuracy and Maintenance
        </h2>
        <p>
          All information in your listing must be accurate and must be kept up to date. The
          asking price must reflect the actual price at which you are willing to let or sell
          the property. Descriptions must accurately reflect the property&apos;s condition,
          size, amenities, and location. Photographs must show the current condition of the
          property.
        </p>
        <p className="mt-3">
          You must remove or update your listing promptly when the property is let, sold, or
          is otherwise no longer available. Listings for properties that are no longer available
          mislead property hunters and breach both the Listing Policy and the Consumer
          Protection Act 2012. KejaLens may remove listings it considers stale or misleading
          without notice.
        </p>
      </section>

      <section>
        <h2 className="text-xl font-bold text-[#1B5E3B] border-l-4 border-[#1B5E3B] pl-4 mb-4">
          3. Interactions with Property Hunters
        </h2>
        <p>
          Property owners are responsible for all direct communications with property hunters
          arising from listings on KejaLens. KejaLens is not a party to any tenancy or sale
          agreement. You must comply with all applicable Kenyan law in your dealings with
          prospective tenants and buyers, including the <em>Landlord and Tenant (Shops, Hotels
          and Catering Establishments) Act Cap 301</em>, the{' '}
          <em>Rent Restriction Act Cap 296</em> (where applicable), and all fair dealing
          obligations under the <em>Consumer Protection Act 2012</em>.
        </p>
        <p className="mt-3">
          Property owners must not demand deposits, advance payments, or viewing fees from
          property hunters before a formal agreement has been concluded and the property
          physically inspected. Demanding advance fees before viewing is a common form of
          property fraud in Kenya and will result in immediate account suspension and potential
          referral to law enforcement.
        </p>
      </section>

      <section>
        <h2 className="text-xl font-bold text-[#1B5E3B] border-l-4 border-[#1B5E3B] pl-4 mb-4">
          4. Verification and Responsibilities
        </h2>
        <p>
          Participation in the KejaLens property verification programme is voluntary but
          strongly encouraged. A verified badge signals to property hunters that your ownership
          documents have been reviewed and found consistent with your claim, which increases
          enquiry conversion rates. See the Property Verification Policy for full details.
        </p>
        <p className="mt-3">
          Property owners remain solely responsible for the accuracy and legality of their
          listings, the condition and fitness for purpose of their properties, the terms of
          any tenancy or sale agreement, and compliance with all applicable regulatory
          requirements including those of the National Environment Management Authority (NEMA),
          Nairobi City County, or other relevant county or national authorities.
        </p>
      </section>
    </article>
  );
}

function DeveloperTermsContent() {
  return (
    <article className="space-y-8 text-gray-800 text-sm leading-relaxed">
      <section>
        <h2 className="text-xl font-bold text-[#1B5E3B] border-l-4 border-[#1B5E3B] pl-4 mb-4">
          1. Developer Account Requirements
        </h2>
        <p>
          Property developers who wish to advertise developments — including off-plan projects,
          new residential or commercial developments, and mixed-use schemes — must register a
          developer account on KejaLens. The developer account must accurately reflect the
          legal name of the development company, its registration number, and the name and
          contact details of the responsible person. KejaLens may request confirmation of
          company registration documents at any time.
        </p>
        <p className="mt-3">
          All agents advertising units within a development must do so under the developer
          account or with the developer&apos;s explicit written authority. Developers are
          responsible for the conduct of all agents advertising on their behalf on KejaLens.
        </p>
      </section>

      <section>
        <h2 className="text-xl font-bold text-[#1B5E3B] border-l-4 border-[#1B5E3B] pl-4 mb-4">
          2. Off-Plan Listings
        </h2>
        <p>
          Off-plan listings — that is, listings for properties that have not yet been completed
          — are permitted on KejaLens subject to additional requirements. Off-plan listings
          must clearly state: that the development is off-plan; the anticipated completion date,
          expressed as a quarter and year rather than a specific date; the current stage of
          development (pre-construction, foundation, superstructure, fit-out, or complete); and
          any planning approvals or regulatory consents obtained, including NEMA approval where
          applicable.
        </p>
        <p className="mt-3">
          Off-plan listings must not misrepresent the stage of completion, the likelihood of
          completion on time, or the number of units remaining. Developers must update their
          listings to reflect material changes in the development timeline, pricing, or
          regulatory status within five working days of such a change.
        </p>
      </section>

      <section>
        <h2 className="text-xl font-bold text-[#1B5E3B] border-l-4 border-[#1B5E3B] pl-4 mb-4">
          3. Deposits and Payment Terms for Off-Plan
        </h2>
        <p>
          Developers who collect reservation deposits or other payments from buyers of off-plan
          units through or as a result of KejaLens listings are solely responsible for ensuring
          that those payment terms comply with all applicable Kenyan law, including obligations
          under the <em>Law of Contract Act Cap 23</em> and any applicable securities or
          investment regulations. KejaLens does not facilitate, hold, or guarantee any deposits
          or payments for off-plan properties.
        </p>
        <p className="mt-3">
          Buyers of off-plan properties are strongly advised to obtain independent legal advice
          from a licensed advocate before committing to any off-plan purchase, to verify the
          developer&apos;s track record and regulatory compliance, and to ensure that any
          reservation or purchase agreement contains adequate protections in the event of
          project delay or cancellation.
        </p>
      </section>

      <section>
        <h2 className="text-xl font-bold text-[#1B5E3B] border-l-4 border-[#1B5E3B] pl-4 mb-4">
          4. Accuracy, Imagery, and Renders
        </h2>
        <p>
          Architectural renders, computer-generated imagery (CGI), and artist&apos;s impressions
          are permitted in off-plan listings and new development listings, provided they are
          clearly labelled as &ldquo;Computer generated image – indicative only&rdquo; or
          equivalent. Renders must not materially misrepresent the actual development. Where
          the completed development differs materially from the renders used in a listing,
          the developer must update or remove those images promptly.
        </p>
        <p className="mt-3">
          KejaLens may remove any renders or images it considers misleading, and may suspend
          developer accounts where imagery is found to systematically misrepresent developments
          advertised on the Platform.
        </p>
      </section>
    </article>
  );
}

// ─── Content router ───────────────────────────────────────────────────────────

function LegalPageContent({ slug }: { slug: LegalSlug }) {
  switch (slug) {
    case 'terms-of-service':
      return <TermsOfServiceContent />;
    case 'privacy-policy':
      return <PrivacyPolicyContent />;
    case 'cookie-policy':
      return <CookiePolicyContent />;
    case 'listing-policy':
      return <ListingPolicyContent />;
    case 'property-verification-policy':
      return <PropertyVerificationPolicyContent />;
    case 'anti-fraud-policy':
      return <AntiFraudPolicyContent />;
    case 'payments-and-refunds-policy':
      return <PaymentsAndRefundsPolicyContent />;
    case 'complaints-and-disputes-policy':
      return <ComplaintsAndDisputesPolicyContent />;
    case 'agent-terms':
      return <AgentTermsContent />;
    case 'property-owner-terms':
      return <PropertyOwnerTermsContent />;
    case 'developer-terms':
      return <DeveloperTermsContent />;
  }
}

// ReconsentBannerClient (imported below) renders the banner only when
// ?reconsent=true is in the URL — checked client-side so this page stays static.

// ─── Page component ───────────────────────────────────────────────────────────

export default async function LegalPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug: rawSlug } = await params;
  const slug = rawSlug as LegalSlug;
  if (!SLUGS.includes(slug)) notFound();

  const meta = PAGE_META[slug];

  return (
    <>
      <Navbar />
      <main className="min-h-screen bg-[#faf7f2]">
        {/* Hero banner */}
        <div
          className="w-full py-16 px-4"
          style={{
            background: 'linear-gradient(135deg, #0f3522 0%, #1B5E3B 60%, #2d7a56 100%)',
          }}
        >
          <div className="mx-auto max-w-4xl">
            <p className="text-emerald-300 text-sm font-medium tracking-widest uppercase mb-3">
              Legal
            </p>
            <h1 className="text-white text-4xl sm:text-5xl font-bold mb-4">{meta.title}</h1>
            <div className="flex flex-wrap gap-4 text-emerald-200 text-sm">
              <span>Effective: {EFFECTIVE_DATE}</span>
              <span className="hidden sm:inline">·</span>
              <span>Version {VERSION}</span>
              <span className="hidden sm:inline">·</span>
              <span>{OPERATING_ENTITY}</span>
            </div>
          </div>
        </div>

        <div className="mx-auto max-w-4xl px-4 sm:px-6 lg:px-8 py-12">
          {/* ReconsentBannerClient shown on terms-of-service; visibility gated by ?reconsent=true client-side */}
          {slug === 'terms-of-service' && <ReconsentBannerClient />}
          <LegalPageContent slug={slug} />
        </div>
      </main>
      <Footer />
    </>
  );
}

// ─── Client component for re-consent banner ──────────────────────────────────

import ReconsentBannerClient from './ReconsentBannerClient';
