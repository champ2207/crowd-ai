/// <reference types="@cloudflare/workers-types" />
declare namespace Cloudflare { interface Env { DB:D1Database; ADMIN_EMAIL?:string; OPENAI_API_KEY?:string; OPENAI_MODEL?:string; PUBLIC_EMAIL?:string; PUBLIC_PHONE?:string; PUBLIC_TELEGRAM?:string; } }
