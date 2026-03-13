import { runCommerceFlow } from "./workflow/commerce-flow.js";

runCommerceFlow()
  .then((eventsPath) => {
    console.log(`Events saved to: ${eventsPath}`);
    process.exit(0);
  })
  .catch((err) => {
    console.error("Commerce flow failed:", err);
    process.exit(1);
  });
