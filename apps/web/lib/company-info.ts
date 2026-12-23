/**
 * KejaLens company information.
 * Only confirmed facts are recorded here.
 * Items marked as pending must NOT be published to production.
 */
export const COMPANY_INFO = {
  tradingName: 'KejaLens™',
  domain: 'kejalens.ellines.co.ke',
  emails: {
    support: 'kejalens@ellines.co.ke',
    info: 'info@ellines.co.ke',
  },
  phones: ['+254748255466', '+254715660702', '+254728807213'],
  whatsapp: ['+254748255466', '+254715660702'],
  attribution: 'Ellines Tech',
  // --- PENDING CONFIRMATION (do not publish legal pages until resolved) ---
  legalNamePending: true,
  legalName: '[COMPANY LEGAL NAME — pending confirmation]',
  registrationNumber: '[COMPANY REGISTRATION NUMBER — pending confirmation]',
  registeredAddress: '[REGISTERED ADDRESS — pending confirmation]',
} as const;
