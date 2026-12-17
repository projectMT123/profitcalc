/**
 * Privacy policy shown in the app. Keep in sync with docs/PRIVACY.md, which is
 * the copy to host publicly for the App Store and Google Play listings.
 */
export const PRIVACY_EFFECTIVE_DATE = '17 December 2026';

export const PRIVACY_SECTIONS: { title: string; body: string }[] = [
  {
    title: 'Summary',
    body: 'ProfitCalc does not collect, transmit or sell any personal data. There is no account, no login, no advertising and no analytics. Everything you enter stays on your device.',
  },
  {
    title: 'Data stored on your device',
    body: 'Products, calculations, history and settings are stored in a local database inside the app. They are removed when you delete the app. We have no access to them.',
  },
  {
    title: 'Backups and exports',
    body: 'When you create a backup or export a CSV or PDF file, the file is created on your device and handed to the system share sheet. You choose where it goes (for example Files, iCloud Drive, Google Drive or email). Those services are governed by their own privacy policies.',
  },
  {
    title: 'Purchases',
    body: 'The optional one-time Premium purchase is processed entirely by Apple App Store or Google Play. We never see your payment details. The app keeps a local record of the purchase transaction identifier so Premium works offline, and asks the store to confirm ownership when you restore purchases.',
  },
  {
    title: 'Network access',
    body: 'The app works fully offline. The only network communication is between the app and the App Store or Google Play billing service when you view the Premium price, purchase or restore.',
  },
  {
    title: 'Children',
    body: 'ProfitCalc is a business tool and is not directed at children. It does not knowingly collect data from anyone.',
  },
  {
    title: 'Changes',
    body: 'If this policy changes, the updated version will be published with the app update and on the policy web page, with a new effective date.',
  },
  {
    title: 'Contact',
    body: 'Questions about this policy can be sent through the support contact listed on the app’s App Store or Google Play page.',
  },
];
