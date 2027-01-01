/// <reference types="@fastify/cookie" />

import type { FastifyRequest, FastifyReply } from "fastify";

declare module "fastify" {
  interface FastifyRequest {
    cookies: { [cookieName: string]: string | undefined };
  }
  interface FastifyReply {
    setCookie(
      name: string,
      value: string,
      options?: Record<string, unknown>
    ): FastifyReply;
    clearCookie(name: string, options?: Record<string, unknown>): FastifyReply;
  }
}
