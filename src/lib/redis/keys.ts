export const sessionKey = (sessionId: string) => `session:${sessionId}`;
export const dashboardKey = (userId: string) => `dashboard:${userId}`;
export const incidentCountKey = (userId: string) => `incident-count:${userId}`;
export const userEventsChannel = (userId: string) => `ops:user:${userId}`;
