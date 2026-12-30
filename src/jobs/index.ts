import { startWorkers, closeWorkers } from "./workers";
import { registerCronJobs } from "./scheduler";
import { closeQueues } from "./queues";

export const startJobs = async () => {
  startWorkers();
  await registerCronJobs();
};

export const shutdownJobs = async () => {
  await closeWorkers();
  await closeQueues();
};
