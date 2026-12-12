// Each topic module exports: id, title, icon, description, explore(view), levels, makeTask(levelIdx).
// To add a topic: create the module, import it here, and add its file to sw.js.
import zahlenstrahl from './zahlenstrahl.js';

export const topics = [zahlenstrahl];
export const topicById = (id) => topics.find((t) => t.id === id);
