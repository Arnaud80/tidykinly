import { createCronNotificationsHandler } from '../server/cron-notifications.mjs';
export default createCronNotificationsHandler(process.env);
