import { UnauthorizedException } from '@nestjs/common';
import { CsrfMiddleware } from './csrf.middleware';

/**
 * Unit spec pinning the double-submit-cookie CSRF behaviour of CsrfMiddleware
 * before any frontend integration change. The middleware is driven directly
 * with stub req/res objects; no Nest application is needed.
 */
describe('CsrfMiddleware', () => {
  const HEX_64 = /^[a-f0-9]{64}$/;

  interface StubRes {
    setCookie: jest.Mock;
    send: jest.Mock;
  }

  interface StubReq {
    url: string;
    method: string;
    cookies: Record<string, string>;
    headers: Record<string, string>;
  }

  function makeRes(): StubRes {
    return { setCookie: jest.fn(), send: jest.fn() };
  }

  function makeReq(overrides: {
    url?: string;
    method?: string;
    cookies?: Record<string, string>;
    headers?: Record<string, string>;
  }): StubReq {
    return {
      url: overrides.url ?? '/api/v1/listings',
      method: overrides.method ?? 'GET',
      cookies: overrides.cookies ?? {},
      headers: overrides.headers ?? {},
    };
  }

  it('issues a fresh token on GET /api/v1/csrf-token as an HttpOnly strict cookie matching the JSON body', () => {
    const middleware = new CsrfMiddleware();
    const req = makeReq({ url: '/api/v1/csrf-token', method: 'GET' });
    const res = makeRes();
    const next = jest.fn();

    middleware.use(req as never, res as never, next);

    expect(res.setCookie).toHaveBeenCalledTimes(1);
    const [cookieName, cookieValue, cookieOptions] = res.setCookie.mock.calls[0] as [
      string,
      string,
      Record<string, unknown>,
    ];
    expect(cookieName).toBe('csrf_token');
    expect(cookieValue).toMatch(HEX_64);
    expect(cookieOptions).toEqual({
      httpOnly: true,
      sameSite: 'strict',
      secure: process.env.NODE_ENV === 'production',
      path: '/',
    });
    expect(res.send).toHaveBeenCalledWith({ csrfToken: cookieValue });
    expect(next).not.toHaveBeenCalled();
  });

  it('still issues a token when the csrf-token endpoint is called with a query string', () => {
    const middleware = new CsrfMiddleware();
    const req = makeReq({ url: '/api/v1/csrf-token?x=1', method: 'GET' });
    const res = makeRes();

    middleware.use(req as never, res as never, jest.fn());

    const [cookieName, cookieValue] = res.setCookie.mock.calls[0] as [string, string];
    expect(cookieName).toBe('csrf_token');
    expect(cookieValue).toMatch(HEX_64);
    expect(res.send).toHaveBeenCalledWith({ csrfToken: cookieValue });
  });

  it.each(['POST', 'PUT', 'PATCH', 'DELETE'] as const)(
    'rejects %s with neither cookie nor header',
    (method) => {
      const middleware = new CsrfMiddleware();
      const req = makeReq({ url: '/api/v1/listings', method });
      const res = makeRes();
      const next = jest.fn();

      expect(() => middleware.use(req as never, res as never, next)).toThrow(
        UnauthorizedException,
      );
      expect(() => middleware.use(req as never, res as never, next)).toThrow(
        'CSRF token mismatch',
      );
      expect(next).not.toHaveBeenCalled();
      expect(res.send).not.toHaveBeenCalled();
      expect(res.setCookie).not.toHaveBeenCalled();
    },
  );

  it('rejects a mutating request with the header present but no csrf_token cookie', () => {
    const middleware = new CsrfMiddleware();
    const req = makeReq({
      url: '/api/v1/auth/login',
      method: 'POST',
      headers: { 'x-csrf-token': 'a'.repeat(64) },
    });
    const next = jest.fn();

    expect(() => middleware.use(req as never, makeRes() as never, next)).toThrow(
      'CSRF token mismatch',
    );
    expect(next).not.toHaveBeenCalled();
  });

  it('rejects a mutating request with the cookie present but no X-CSRF-Token header', () => {
    const middleware = new CsrfMiddleware();
    const req = makeReq({
      url: '/api/v1/auth/login',
      method: 'POST',
      cookies: { csrf_token: 'a'.repeat(64) },
    });
    const next = jest.fn();

    expect(() => middleware.use(req as never, makeRes() as never, next)).toThrow(
      'CSRF token mismatch',
    );
    expect(next).not.toHaveBeenCalled();
  });

  it('rejects a mutating request whose header value differs from the cookie value', () => {
    const middleware = new CsrfMiddleware();
    const req = makeReq({
      url: '/api/v1/listings/some-id',
      method: 'PATCH',
      cookies: { csrf_token: 'a'.repeat(64) },
      headers: { 'x-csrf-token': 'b'.repeat(64) },
    });
    const next = jest.fn();

    expect(() => middleware.use(req as never, makeRes() as never, next)).toThrow(
      'CSRF token mismatch',
    );
    expect(next).not.toHaveBeenCalled();
  });

  it.each([
    '/api/v1/me/saved-properties/lst_1',
  ])('requires a CSRF pair on the saved-property mutation %s and rejects it without the header', (path) => {
    const middleware = new CsrfMiddleware();
    const req = makeReq({
      url: path,
      method: 'POST',
      cookies: { csrf_token: 'a'.repeat(64) },
    });
    const res = makeRes();

    expect(() => middleware.use(req as never, res as never, jest.fn())).toThrow(
      'CSRF token mismatch',
    );
    expect(res.send).not.toHaveBeenCalled();
  });

  it('lets the saved-property save and unsave mutations through with a matching cookie/header pair', () => {
    const middleware = new CsrfMiddleware();
    const token = 'd'.repeat(64);
    const paths = [
      { url: '/api/v1/me/saved-properties/lst_1', method: 'POST' },
      { url: '/api/v1/me/saved-properties/lst_1', method: 'DELETE' },
    ];
    for (const { url, method } of paths) {
      const req = makeReq({
        url,
        method,
        cookies: { csrf_token: token },
        headers: { 'x-csrf-token': token },
      });
      const res = makeRes();
      const next = jest.fn();

      middleware.use(req as never, res as never, next);

      expect(next).toHaveBeenCalledTimes(1);
      expect(res.setCookie).not.toHaveBeenCalled();
      expect(res.send).not.toHaveBeenCalled();
    }
  });

  it('passes GET /api/v1/me/saved-properties through with no token required', () => {
    const middleware = new CsrfMiddleware();
    const req = makeReq({ url: '/api/v1/me/saved-properties', method: 'GET' });
    const res = makeRes();
    const next = jest.fn();

    middleware.use(req as never, res as never, next);

    expect(next).toHaveBeenCalledTimes(1);
    expect(res.setCookie).not.toHaveBeenCalled();
    expect(res.send).not.toHaveBeenCalled();
  });

  it('lets a mutating request through when the cookie and header values match', () => {
    const middleware = new CsrfMiddleware();
    const token = 'c'.repeat(64);
    const req = makeReq({
      url: '/api/v1/listings/some-id',
      method: 'DELETE',
      cookies: { csrf_token: token },
      headers: { 'x-csrf-token': token },
    });
    const res = makeRes();
    const next = jest.fn();

    middleware.use(req as never, res as never, next);

    expect(next).toHaveBeenCalledTimes(1);
    expect(res.setCookie).not.toHaveBeenCalled();
    expect(res.send).not.toHaveBeenCalled();
  });

  it.each(['GET', 'HEAD', 'OPTIONS'] as const)(
    'passes %s requests through with no token required',
    (method) => {
      const middleware = new CsrfMiddleware();
      const req = makeReq({ url: '/api/v1/listings', method });
      const res = makeRes();
      const next = jest.fn();

      middleware.use(req as never, res as never, next);

      expect(next).toHaveBeenCalledTimes(1);
      expect(res.setCookie).not.toHaveBeenCalled();
      expect(res.send).not.toHaveBeenCalled();
    },
  );

  it.each([
    '/api/v1/payments/paystack/webhook',
    '/api/v1/payments/paypal/webhook',
    '/api/v1/whatsapp/webhook',
  ])('exempts the %s webhook route from CSRF validation', (path) => {
    const middleware = new CsrfMiddleware();
    const req = makeReq({ url: path, method: 'POST' });
    const res = makeRes();
    const next = jest.fn();

    middleware.use(req as never, res as never, next);

    expect(next).toHaveBeenCalledTimes(1);
    expect(res.setCookie).not.toHaveBeenCalled();
    expect(res.send).not.toHaveBeenCalled();
  });
});
