# Quiz-Chauk

## Question reports

All quiz pages load the shared `report.js` script. To enable reports:

1. In `report.js`, replace `YOUR_MAKE_WEBHOOK_URL` with a Make custom webhook URL.
2. In Make, map the incoming `class`, `subject`, optional `part`, `chapter`,
   `questionNumber`, and `questionText` fields to a Telegram Bot **Send a
   Message** module. Connect the bot and add it to the private group in Make;
   never put the Telegram bot token in this website.
3. Add a Webhook Response module after the Telegram action with a successful
   2xx status and the `Access-Control-Allow-Origin: *` response header. The
   browser uses this response to show the success message.

The webhook URL is public in client-side code. Keep the Make scenario limited
to the report action and add any required abuse protection in Make.
