// ============================================================
//  SETTINGS — the only file you need to edit
// ============================================================
window.APP_CONFIG = {
  // Paste your Google Apps Script "Web app" URL between the quotes
  // (see README step 3). It looks like:
  // https://script.google.com/macros/s/AKfy..../exec
  // While this is empty the app runs in DEMO MODE: log in with ID DEMO01 and PIN 1234,
  // and reports are only saved on that device.
  API_URL: 'https://script.google.com/macros/s/AKfycbzRbzdSU1J3PQndk7NksxM3O1cZ16aQNhcnogNKL-SIUqUbk2EdN_DKpvloDPDk2u32/exec',

  APP_NAME: 'Piano Service Reports',
  MAX_PHOTOS: 3,
  PHOTO_MAX_PIXELS: 1600,   // longest side after automatic resizing
  PHOTO_QUALITY: 0.8,       // JPEG quality 0–1
};
