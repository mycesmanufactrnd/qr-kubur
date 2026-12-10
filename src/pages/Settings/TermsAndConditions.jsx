// @ts-nocheck
import { useNavigate } from 'react-router-dom';
import { Button } from "@/components/ui/button";
import { ArrowLeft } from 'lucide-react';
import { translate } from '@/utils/translations';

// Top-level headings, for the desktop "On this page" list (same translate keys as the headings).
const TERMS_SECTIONS = [
  "1.0 Interpretation and Definitions",
  "2.0 Acknowledgment",
  "3.0 User Accounts",
  "4.0 User-Generated Content",
  "5.0 Intellectual Property Rights",
  "6.0 Feedback and Suggestions",
  "7.0 Purchases and Payments",
  "8.0 Subscription Plans",
  "9.0 Links to Other Websites",
  "10.0 Promotions, Contests and Sweepstakes",
  "11.0 Links from a Third-Party Social Media Service",
  "12.0 Termination",
  "13.0 Limitation of Liability",
  '14.0 "AS IS" and "AS AVAILABLE" Disclaimer',
  "15.0 Governing Law",
  "16.0 Disputes Resolution",
  "17.0 Severability and Waiver",
  "18.0 Translation Interpretation",
  "19.0 Changes to These Terms and Conditions",
  "20.0 Contact Us",
];

export default function TermsAndConditions() {
  const navigate = useNavigate();

  return (
    <div className="max-w-4xl mx-auto space-y-4 h-screen flex flex-col pb-10 lg:h-auto lg:pb-0 lg:space-y-6 xl:max-w-6xl xl:grid xl:grid-cols-[minmax(0,1fr)_16rem] xl:gap-x-8 xl:gap-y-6 xl:space-y-0 xl:items-start">
      <div className="flex items-center gap-3 pt-2 lg:pt-0 xl:col-span-2">
        <Button
          variant="ghost"
          size="icon"
          onClick={() => navigate(-1)}
          className="h-8 w-8 lg:h-10 lg:w-10 lg:rounded-full lg:bg-white lg:shadow-sm lg:ring-1 lg:ring-slate-200 lg:hover:bg-emerald-50 lg:dark:bg-slate-800 lg:dark:ring-slate-700 lg:dark:hover:bg-slate-700"
        >
          <ArrowLeft className="w-5 h-5" />
        </Button>
        <h1 className="text-xl font-bold text-gray-900 dark:text-slate-100 lg:text-2xl lg:tracking-tight">
          {translate('Terms & Conditions')}
        </h1>
      </div>

      <div className="flex-1 bg-white dark:bg-slate-800 rounded-lg shadow-md overflow-y-auto p-6 lg:overflow-visible lg:rounded-2xl lg:shadow-sm lg:border lg:border-slate-200/80 lg:dark:border-slate-700 lg:px-12 lg:py-10 xl:col-start-1 xl:row-start-2">
        <div className="text-gray-700 dark:text-slate-300 space-y-4 leading-relaxed">

          <p>{translate('Last updated: January 22, 2026')}</p>
          <p>{translate('Please read these terms and conditions carefully before using Our Service.')}</p>

          <p id="terms-section-0" className="lg:scroll-mt-6 lg:pt-2 lg:text-lg lg:text-gray-900 lg:dark:text-slate-100"><strong>{translate('1.0 Interpretation and Definitions')}</strong></p>

          <p><strong>{translate('1.1 Interpretation')}</strong></p>
          <p>
            {translate('The words whose initial letters are capitalized have meanings defined under the following conditions. The following definitions shall have the same meaning regardless of whether they appear in singular or in plural.')}
          </p>

          <p><strong>{translate('1.2 Definitions')}</strong></p>
          <p>{translate('For the purposes of these Terms and Conditions:')}</p>
          <ul className="list-disc pl-6 space-y-2">
            <li><strong>{translate('Affiliate')}</strong> {translate('means an entity that controls, is controlled by, or is under common control with a party, where "control" means ownership of 50% or more of the shares, equity interest or other securities entitled to vote for election of directors or other managing authority.')}</li>
            <li><strong>{translate('Country')}</strong> {translate('refers to: Malaysia')}</li>
            <li><strong>{translate('Company')}</strong> {translate('(referred to as either "the Company", "We", "Us" or "Our" in these Terms and Conditions) refers to MyCES Manufacturing Sdn. Bhd.')}</li>
            <li><strong>{translate('Device')}</strong> {translate('means any device that can access the Service such as a computer, a cell phone or a digital tablet.')}</li>
            <li><strong>{translate('Service')}</strong> {translate('refers to the Website.')}</li>
            <li><strong>{translate('Terms and Conditions')}</strong> {translate('(also referred to as "Terms") means these Terms and Conditions, including any documents expressly incorporated by reference, which govern Your access to and use of the Service and form the entire agreement between You and the Company regarding the Service.')}</li>
            <li><strong>{translate('Third-Party Social Media Service')}</strong> {translate('means any services or content (including data, information, products or services) provided by a third party that is displayed, included, made available, or linked to through the Service.')}</li>
            <li><strong>{translate('Website')}</strong> {translate('QubuR, accessible from google.com')}</li>
            <li><strong>{translate('You')}</strong> {translate('means the individual accessing or using the Service, or the company, or other legal entity on behalf of which such individual is accessing or using the Service, as applicable.')}</li>
          </ul>

          <p id="terms-section-1" className="lg:scroll-mt-6 lg:pt-2 lg:text-lg lg:text-gray-900 lg:dark:text-slate-100"><strong>{translate('2.0 Acknowledgment')}</strong></p>
          <p>
            {translate('These are the Terms and Conditions governing the use of this Service and the agreement between You and the Company. These Terms and Conditions set out the rights and obligations of all users regarding the use of the Service.')}
          </p>
          <p>
            {translate('Your access to and use of the Service is conditioned on Your acceptance of and compliance with these Terms and Conditions. These Terms apply to all visitors, users and others who access or use the Service.')}
          </p>
          <p>
            {translate('By accessing or using the Service You agree to be bound by these Terms. If You disagree with any part of these Terms then You may not access the Service.')}
          </p>
          <p>
            {translate('You represent that you are over the age of 18. The Company does not permit those under 18 to use the Service.')}
          </p>
          <p>
            {translate('Your access to and use of the Service is also subject to Our Privacy Policy, which describes how We collect, use, and disclose personal information.')}
          </p>
          <p>
            {translate('Please read Our Privacy Policy carefully before using Our Service.')}
          </p>

          <p id="terms-section-2" className="lg:scroll-mt-6 lg:pt-2 lg:text-lg lg:text-gray-900 lg:dark:text-slate-100"><strong>{translate('3.0 User Accounts')}</strong></p>
          <p>
            {translate('Users may create accounts to access certain features of the Service. You are responsible for maintaining the confidentiality of Your login credentials and for any activity under Your account.')}
          </p>
          <p>
            {translate('You agree to provide accurate, complete, and current information and to update such information as necessary.')}
          </p>

          <p id="terms-section-3" className="lg:scroll-mt-6 lg:pt-2 lg:text-lg lg:text-gray-900 lg:dark:text-slate-100"><strong>{translate('4.0 User-Generated Content')}</strong></p>
          <p>
            {translate('Users may create, upload, submit, store, or share content through the Service. By uploading or submitting content, You represent that You have the rights to use and share such content and grant the Company a non-exclusive, worldwide, royalty-free license to use, modify, display, reproduce, and distribute the content for the purposes of operating and improving the Service.')}
          </p>
          <p>
            {translate('The Company reserves the right to remove or restrict any content that violates these Terms, applicable laws, or community guidelines.')}
          </p>

          <p id="terms-section-4" className="lg:scroll-mt-6 lg:pt-2 lg:text-lg lg:text-gray-900 lg:dark:text-slate-100"><strong>{translate('5.0 Intellectual Property Rights')}</strong></p>
          <p>
            {translate('All content provided by the Company, including logos, visual designs, graphics, text, trademarks, service marks, and other materials (collectively, "Company Content"), is the exclusive property of the Company or its licensors.')}
          </p>
          <p>
            {translate("You may not use, reproduce, distribute, or create derivative works of any Company Content without the Company's prior written consent.")}
          </p>

          <p id="terms-section-5" className="lg:scroll-mt-6 lg:pt-2 lg:text-lg lg:text-gray-900 lg:dark:text-slate-100"><strong>{translate('6.0 Feedback and Suggestions')}</strong></p>
          <p>
            {translate('Any feedback, suggestions, ideas, or recommendations you provide to the Company regarding the Service ("Feedback") may be used by the Company without any obligation to compensate You.')}
          </p>
          <p>
            {translate('By submitting Feedback, You grant the Company a worldwide, perpetual, irrevocable, royalty-free license to use, copy, modify, distribute, and implement the Feedback in any way it deems appropriate.')}
          </p>

          <p id="terms-section-6" className="lg:scroll-mt-6 lg:pt-2 lg:text-lg lg:text-gray-900 lg:dark:text-slate-100"><strong>{translate('7.0 Purchases and Payments')}</strong></p>
          <p>
            {translate('The Service may allow users to purchase goods, items, or services offered by the Company. All purchases are one-time payments unless specified otherwise.')}
          </p>

          <p id="terms-section-7" className="lg:scroll-mt-6 lg:pt-2 lg:text-lg lg:text-gray-900 lg:dark:text-slate-100"><strong>{translate('8.0 Subscription Plans')}</strong></p>
          <p>
            {translate('We may offer subscription-based services that provide access to additional features or benefits. Subscription terms, including billing cycles, pricing, and cancellation policies, will be provided at the time of subscription.')}
          </p>

          <p id="terms-section-8" className="lg:scroll-mt-6 lg:pt-2 lg:text-lg lg:text-gray-900 lg:dark:text-slate-100"><strong>{translate('9.0 Links to Other Websites')}</strong></p>
          <p>
            {translate('Our Service may contain links to third-party websites or services that are not owned or controlled by the Company.')}
          </p>
          <p>
            {translate('The Company has no control over, and assumes no responsibility for, the content, privacy policies, or practices of any third-party websites or services. You further acknowledge and agree that the Company shall not be responsible or liable, directly or indirectly, for any damage or loss caused or alleged to be caused by or in connection with the use of or reliance on any such content, goods or services available on or through any such websites or services.')}
          </p>

          <p>
            {translate('We strongly advise You to read the terms and conditions and privacy policies of any third-party websites or services that You visit.')}
          </p>

          <p id="terms-section-9" className="lg:scroll-mt-6 lg:pt-2 lg:text-lg lg:text-gray-900 lg:dark:text-slate-100"><strong>{translate('10.0 Promotions, Contests and Sweepstakes')}</strong></p>
          <p>
            {translate('From time to time, the Company may offer promotions, contests, or sweepstakes. Participation in such events is subject to additional terms and conditions provided by the Company. The Company reserves the right to modify, suspend, or terminate any promotion, contest, or sweepstake at any time without prior notice.')}
          </p>

          <p id="terms-section-10" className="lg:scroll-mt-6 lg:pt-2 lg:text-lg lg:text-gray-900 lg:dark:text-slate-100"><strong>{translate('11.0 Links from a Third-Party Social Media Service')}</strong></p>
          <p>
            {translate('The Service may display, include, make available, or link to content or services provided by a Third-Party Social Media Service. A Third-Party Social Media Service is not owned or controlled by the Company, and the Company does not endorse or assume responsibility for any Third-Party Social Media Service.')}
          </p>
          <p>
            {translate("You acknowledge and agree that the Company shall not be responsible or liable, directly or indirectly, for any damage or loss caused or alleged to be caused by or in connection with Your access to or use of any Third-Party Social Media Service, including any content, goods, or services made available through them. Your use of any Third-Party Social Media Service is governed by that Third-Party Social Media Service's terms and privacy policies.")}
          </p>

          <p id="terms-section-11" className="lg:scroll-mt-6 lg:pt-2 lg:text-lg lg:text-gray-900 lg:dark:text-slate-100"><strong>{translate('12.0 Termination')}</strong></p>
          <p>
            {translate('We may terminate or suspend Your access immediately, without prior notice or liability, for any reason, including if You breach these Terms.')}
          </p>
          <p>
            {translate('Upon termination, Your right to use the Service will cease immediately.')}
          </p>

          <p id="terms-section-12" className="lg:scroll-mt-6 lg:pt-2 lg:text-lg lg:text-gray-900 lg:dark:text-slate-100"><strong>{translate('13.0 Limitation of Liability')}</strong></p>
          <p>
            {translate('Notwithstanding any damages that You might incur, the entire liability of the Company and any of its suppliers under any provision of these Terms and Your exclusive remedy for all of the foregoing shall be limited to the amount actually paid by You through the Service.')}
          </p>
          <p>
            {translate('To the maximum extent permitted by applicable law, in no event shall the Company or its suppliers be liable for any special, incidental, indirect, or consequential damages whatsoever (including, but not limited to, damages for loss of profits, loss of data or other information, for business interruption, for personal injury, loss of privacy arising out of or in any way related to the use of or inability to use the Service, third-party software and/or third-party hardware used with the Service, or otherwise in connection with any provision of these Terms), even if the Company or any supplier has been advised of the possibility of such damages and even if the remedy fails of its essential purpose.')}
          </p>
          <p>
            {translate("Some states do not allow the exclusion of implied warranties or limitation of liability for incidental or consequential damages, which means that some of the above limitations may not apply. In these states, each party's liability will be limited to the greatest extent permitted by law.")}
          </p>

          <p id="terms-section-13" className="lg:scroll-mt-6 lg:pt-2 lg:text-lg lg:text-gray-900 lg:dark:text-slate-100"><strong>{translate('14.0 "AS IS" and "AS AVAILABLE" Disclaimer')}</strong></p>
          <p>
            {translate('The Service is provided to You "AS IS" and "AS AVAILABLE" and with all faults and defects without warranty of any kind. To the maximum extent permitted under applicable law, the Company, on its own behalf and on behalf of its Affiliates and its and their respective licensors and service providers, expressly disclaims all warranties, whether express, implied, statutory or otherwise, with respect to the Service, including all implied warranties of merchantability, fitness for a particular purpose, title and non-infringement, and warranties that may arise out of course of dealing, course of performance, usage or trade practice. Without limitation to the foregoing, the Company provides no warranty or undertaking, and makes no representation of any kind that the Service will meet Your requirements, achieve any intended results, be compatible or work with any other software, applications, systems or services, operate without interruption, meet any performance or reliability standards or be error free or that any errors or defects can or will be corrected.')}
          </p>
          <p>
            {translate("Without limiting the foregoing, neither the Company nor any of the company's provider makes any representation or warranty of any kind, express or implied: (i) as to the operation or availability of the Service, or the information, content, and materials or products included thereon; (ii) that the Service will be uninterrupted or error-free; (iii) as to the accuracy, reliability, or currency of any information or content provided through the Service; or (iv) that the Service, its servers, the content, or e-mails sent from or on behalf of the Company are free of viruses, scripts, trojan horses, worms, malware, timebombs or other harmful components.")}
          </p>
          <p>
            {translate('Some jurisdictions do not allow the exclusion of certain types of warranties or limitations on applicable statutory rights of a consumer, so some or all of the above exclusions and limitations may not apply to You. But in such a case the exclusions and limitations set forth in this section shall be applied to the greatest extent enforceable under applicable law.')}
          </p>

          <p id="terms-section-14" className="lg:scroll-mt-6 lg:pt-2 lg:text-lg lg:text-gray-900 lg:dark:text-slate-100"><strong>{translate('15.0 Governing Law')}</strong></p>
          <p>
            {translate('The laws of the Country, excluding its conflicts of law rules, shall govern these Terms and Your use of the Service. Your use of the Application may also be subject to other local, state, national, or international laws.')}
          </p>

          <p id="terms-section-15" className="lg:scroll-mt-6 lg:pt-2 lg:text-lg lg:text-gray-900 lg:dark:text-slate-100"><strong>{translate('16.0 Disputes Resolution')}</strong></p>
          <p>
            {translate('If You have any concern or dispute about the Service, You agree to first try to resolve the dispute informally by contacting the Company.')}
          </p>

          <p id="terms-section-16" className="lg:scroll-mt-6 lg:pt-2 lg:text-lg lg:text-gray-900 lg:dark:text-slate-100"><strong>{translate('17.0 Severability and Waiver')}</strong></p>
          <p><strong>{translate('17.1 Severability')}</strong></p>
          <p>
            {translate("If any provision of these Terms is held to be unenforceable or invalid, such provision will be changed and interpreted to accomplish the objectives of such provision to the greatest extent possible under applicable law and the remaining provisions will continue in full force and effect.")}
          </p>
          <p><strong>{translate('17.2 Waiver')}</strong></p>
          <p>
            {translate("Except as provided herein, the failure to exercise a right or to require performance of an obligation under these Terms shall not affect a party's ability to exercise such right or require such performance at any time thereafter nor shall the waiver of a breach constitute a waiver of any subsequent breach.")}
          </p>

          <p id="terms-section-17" className="lg:scroll-mt-6 lg:pt-2 lg:text-lg lg:text-gray-900 lg:dark:text-slate-100"><strong>{translate('18.0 Translation Interpretation')}</strong></p>
          <p>
            {translate('These Terms and Conditions may have been translated if We have made them available to You on our Service. You agree that the original English text shall prevail in the case of a dispute.')}
          </p>

          <p id="terms-section-18" className="lg:scroll-mt-6 lg:pt-2 lg:text-lg lg:text-gray-900 lg:dark:text-slate-100"><strong>{translate('19.0 Changes to These Terms and Conditions')}</strong></p>
          <p>
            {translate("We reserve the right, at Our sole discretion, to modify or replace these Terms at any time. If a revision is material We will make reasonable efforts to provide at least 30 days' notice prior to any new terms taking effect. What constitutes a material change will be determined at Our sole discretion.")}
          </p>
          <p>
            {translate('By continuing to access or use Our Service after those revisions become effective, You agree to be bound by the revised terms. If You do not agree to the new terms, in whole or in part, please stop using the Service.')}
          </p>

          <p id="terms-section-19" className="lg:scroll-mt-6 lg:pt-2 lg:text-lg lg:text-gray-900 lg:dark:text-slate-100"><strong>{translate('20.0 Contact Us')}</strong></p>
          <p>{translate('If you have any questions about these Terms and Conditions, You can contact us:')}</p>
          <ul className="list-disc pl-6">
            <li>{translate('By email: admin@mycesgroup.com')}</li>
          </ul>

        </div>
      </div>

      {/* Desktop (xl): sticky "On this page" list */}
      <aside className="hidden xl:block xl:col-start-2 xl:row-start-2 sticky top-8 max-h-[calc(100vh-4rem)] overflow-y-auto rounded-2xl border border-slate-200/80 bg-white p-4 shadow-sm dark:border-slate-700 dark:bg-slate-800/60">
        <p className="px-2 pb-2 text-[11px] font-semibold uppercase tracking-widest text-slate-500 dark:text-slate-400">
          {translate("On this page")}
        </p>
        <nav className="space-y-0.5">
          {TERMS_SECTIONS.map((key, i) => (
            <button
              key={key}
              type="button"
              onClick={() =>
                document
                  .getElementById(`terms-section-${i}`)
                  ?.scrollIntoView({ behavior: "smooth", block: "start" })
              }
              className="w-full rounded-lg px-2 py-1.5 text-left text-[13px] leading-snug text-slate-600 transition-colors hover:bg-emerald-50 hover:text-emerald-700 dark:text-slate-300 dark:hover:bg-emerald-900/30 dark:hover:text-emerald-300"
            >
              {translate(key)}
            </button>
          ))}
        </nav>
      </aside>
    </div>
  );
}
