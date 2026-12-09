/* Display only reminders explicitly prepared by an open calendar. No caching or background scheduling. */
self.addEventListener("notificationclick",event=>{
  event.notification.close();
  const scope=new URL(self.registration.scope);
  const target=new URL(event.notification.data?.href||"calendar.html",scope);
  if(target.origin!==scope.origin||target.pathname!==new URL("calendar.html",scope).pathname)return;
  event.waitUntil(self.clients.openWindow(target.href));
});
