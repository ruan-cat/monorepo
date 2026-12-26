import { defineHandler, redirect, type EventHandlerRequest, type EventHandlerWithFetch } from "nitro/h3";

/** Browser fallback for clients that request the conventional /favicon.ico path. */
const handler: EventHandlerWithFetch<EventHandlerRequest, ReturnType<typeof redirect>> = defineHandler(() =>
	redirect("/favicon.svg", 302),
);
export default handler;
