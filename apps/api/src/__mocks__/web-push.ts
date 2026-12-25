// Stub for web-push (ES module) in Jest (CommonJS) test environment.
// The real module is loaded at runtime via NestJS DI; tests do not need it.
const webpush = {
  setVapidDetails: jest.fn(),
  sendNotification: jest.fn().mockResolvedValue({ statusCode: 201 }),
};
export default webpush;
module.exports = webpush;
