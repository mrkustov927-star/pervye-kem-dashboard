// Public monitoring is suspended. No database requests are made.
Deno.serve(() => new Response(JSON.stringify({error:"Публичная сводка недоступна."}), {
  status: 410,
  headers: {"Content-Type":"application/json; charset=utf-8","Cache-Control":"no-store","X-Content-Type-Options":"nosniff","X-Robots-Tag":"noindex, nofollow"}
}));
