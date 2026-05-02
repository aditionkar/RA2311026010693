
const { Log } = require("../logging_middleware/logger");
const { getAuthorizationHeader, isTokenValid } = require("../vehicle_maintenance_scheduler/config/credentials");
const { MinHeap, createNotificationComparator } = require("./priorityQueue");

const NOTIFICATIONS_API = "http://20.207.122.201/evaluation-service/notifications";
const API_TIMEOUT = 10000; 

const PRIORITY_LABELS = {
  Placement: { level: 1, label: "🔴 HIGH" },
  Result: { level: 2, label: "🟡 MEDIUM" },
  Event: { level: 3, label: "🟢 LOW" },
};

/**
 * @returns {Promise<Array>} 
 */
async function fetchNotifications() {
  try {
    await Log("backend", "info", "controller", "Fetching notifications from evaluation service API");

    if (!isTokenValid()) {
      await Log("backend", "error", "auth", "Access token has expired. Cannot fetch notifications.");
      throw new Error("Access token expired");
    }

    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), API_TIMEOUT);

    await Log("backend", "debug", "controller", `Making GET request to ${NOTIFICATIONS_API}`);

    const response = await fetch(NOTIFICATIONS_API, {
      method: "GET",
      headers: {
        "Content-Type": "application/json",
        Authorization: getAuthorizationHeader(),
      },
      signal: controller.signal,
    });

    clearTimeout(timeoutId);

    if (!response.ok) {
      await Log("backend", "error", "controller", `API returned HTTP ${response.status}`);
      throw new Error(`HTTP error! status: ${response.status}`);
    }

    const data = await response.json();
    const notifications = data.notifications || [];

    await Log(
      "backend",
      "info",
      "controller",
      `Successfully fetched ${notifications.length} notifications from API`
    );

    return notifications;
  } catch (error) {
    await Log("backend", "error", "controller", `Failed to fetch notifications: ${error.message}`);
    throw error;
  }
}

/**
 * @param {Array} notifications 
 * @param {number} topN 
 * @returns {Promise<Array>}
 */
async function sortNotificationsByPriority(notifications, topN = 10) {
  try {
    await Log(
      "backend",
      "info",
      "domain",
      `Sorting ${notifications.length} notifications using MinHeap Priority Queue`
    );

    if (!notifications || notifications.length === 0) {
      await Log("backend", "warn", "domain", "No notifications to sort");
      return [];
    }


    const comparator = createNotificationComparator();
    const heap = new MinHeap(comparator);

    await Log("backend", "debug", "domain", "Building MinHeap from notification array — O(n)");


    heap.buildFromArray(notifications);

    await Log(
      "backend",
      "debug",
      "domain",
      `Heap built successfully with ${heap.size()} elements`
    );


    await Log("backend", "debug", "domain", `Extracting top ${topN} notifications — O(k log n)`);
    const topNotifications = heap.extractTopK(topN);

    await Log(
      "backend",
      "info",
      "domain",
      `Extracted top ${topNotifications.length} notifications successfully`
    );


    const breakdown = {};
    for (const n of topNotifications) {
      breakdown[n.Type] = (breakdown[n.Type] || 0) + 1;
    }
    await Log(
      "backend",
      "info",
      "domain",
      `Priority breakdown: ${JSON.stringify(breakdown)}`
    );

    return topNotifications;
  } catch (error) {
    await Log("backend", "error", "domain", `Sorting failed: ${error.message}`);
    throw error;
  }
}

/**

 * @param {Array} notifications
 * @returns {string} 
 */
function formatNotifications(notifications) {
  const header = "\n" + "=".repeat(90) + "\n" +
    "  TOP 10 CAMPUS NOTIFICATIONS (Sorted by Priority + Recency)\n" +
    "=".repeat(90) + "\n";

  const rows = notifications.map((n, i) => {
    const priority = PRIORITY_LABELS[n.Type] || { level: "?", label: "UNKNOWN" };
    return [
      `  #${(i + 1).toString().padStart(2, "0")} | ${priority.label.padEnd(12)} | ${n.Type.padEnd(10)} | ${n.Message}`,
      `       ID: ${n.ID}`,
      `       Time: ${n.Timestamp}`,
      "",
    ].join("\n");
  });

  const footer = "=".repeat(90);

  return header + rows.join("") + footer;
}

/**

 * @returns {Promise<Array>} 
 */
async function getTopNotifications() {
  try {
    await Log("backend", "info", "domain", "=== Campus Notification Service Starting ===");

  
    const rawNotifications = await fetchNotifications();

  
    const topNotifications = await sortNotificationsByPriority(rawNotifications, 10);


    const formatted = formatNotifications(topNotifications);
    console.log(formatted);

    await Log(
      "backend",
      "info",
      "domain",
      "=== Campus Notification Service Completed Successfully ==="
    );

    return topNotifications;
  } catch (error) {
    await Log("backend", "error", "domain", `Notification service failed: ${error.message}`);
    throw error;
  }
}

module.exports = {
  fetchNotifications,
  sortNotificationsByPriority,
  formatNotifications,
  getTopNotifications,
  PRIORITY_LABELS,
};
