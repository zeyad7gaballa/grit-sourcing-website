GRIT SOURCING — A2P WEBSITE PREPARATION

This branch contains draft website changes for review and setup. It is not deployed.

Files:
- index.html: adds an enquiry form and separate optional, unchecked marketing and service-related SMS consent checkboxes.
- privacy.html: adds SMS data-use, consent-record, and mobile-information sharing disclosures.
- terms.html: adds SMS messaging terms, frequency/rates, STOP and HELP information.
- apps-script/Code.gs: Google Apps Script web-app handler. It emails enquiries to zeyad@gritsourcing.com and logs the enquiry and consent selections in a Google Sheet.

IMPORTANT BEFORE PUBLISHING
1. Review all consent wording against the exact Zoom campaign requirements and your real messaging practices.
2. The form's Apps Script endpoint is intentionally a placeholder. Do not publish the form expecting submissions to work until you deploy the script and replace the placeholder in index.html with the deployed /exec URL.
3. The enquiry handler records the exact consent text currently defined in Code.gs and a version identifier. If the website consent wording changes, update the matching text in Code.gs and increment the version.
4. A website opt-in is only one consent source. Do not treat a cold-call answer, public phone number, skip-traced number, or general enquiry as SMS marketing consent. Keep a separate record of any consent obtained through other permitted channels.
5. Email notifications are sent through the Google account that deploys the script. The script also creates a Google Sheet consent log in that account's Drive.

GOOGLE APPS SCRIPT SETUP
1. Sign in to https://script.google.com/ using zeyad@gritsourcing.com.
2. Create a project named "Grit Sourcing - Website Enquiry Handler".
3. Replace the starter code in Code.gs with apps-script/Code.gs from this repository.
4. Save, select setup from the function dropdown, and click Run. Review and grant the Google Sheets and email permissions. The execution log will show the consent-log spreadsheet URL.
5. Deploy > New deployment > Web app.
6. Execute as: Me. Who has access: Anyone. Deploy and copy the URL ending in /exec.
7. Replace PASTE_YOUR_APPS_SCRIPT_WEB_APP_URL_HERE in index.html with that URL.
8. Test a submission with no SMS boxes selected, marketing only, transactional only, and both selected. Verify the email and spreadsheet rows for each test.

CLOUDFLARE PAGES DEPLOYMENT
1. Keep this branch for review until Apps Script is configured and tested.
2. Merge the reviewed branch into main.
3. In Cloudflare, open the existing grit-sourcing Pages project and deploy the updated site using its established deployment method.
4. Test the live custom domain, form submission, privacy and terms links, mobile layout, and email/log receipt.

A2P REGISTRATION NOTES
- These website checkboxes are optional and unchecked by default.
- Consent for marketing and service-related messages is recorded separately.
- Do not claim consent for people who have not actively selected a checkbox or otherwise provided valid consent.
- Website readiness does not guarantee carrier or Zoom approval. Confirm Zoom's current campaign requirements before submitting.
