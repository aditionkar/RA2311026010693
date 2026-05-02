

const { Log } = require("../logging_middleware/logger");

const notificationStore = new Map();
let notificationCounter = 0;

/**
 * @returns {string}
 */
function generateUUID() {
  return "xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx".replace(/[xy]/g, (c) => {
    const r = (Math.random() * 16) | 0;
    const v = c === "x" ? r : (r & 0x3) | 0x8;
    return v.toString(16);
  });
}

/**
 * @param {Object} params 
 * @param {number} params.page 
 * @param {number} params.limit 
 * @param {string} params.type 
 * @returns {Promise<Object>}
 */
async function getNotifications(params = {}) {
  try {
    const { page = 1, limit = 20, type = null } = params;

    await Log(
      "backend",
      "info",
      "controller",
      `GET /notifications — page: ${page}, limit: ${limit}, type: ${type || "all"}`
    );


    let notifications = Array.from(notificationStore.values());


    if (type) {
      notifications = notifications.filter((n) => n.type === type);
      await Log("backend", "debug", "controller", `Filtered by type '${type}': ${notifications.length} results`);
    }

    notifications.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));

    const totalCount = notifications.length;
    const totalPages = Math.ceil(totalCount / limit);
    const startIndex = (page - 1) * limit;
    const paginatedNotifications = notifications.slice(startIndex, startIndex + limit);

    const response = {
      notifications: paginatedNotifications,
      pagination: {
        currentPage: page,
        totalPages,
        totalCount,
        limit,
        hasNext: page < totalPages,
        hasPrev: page > 1,
      },
    };

    await Log(
      "backend",
      "info",
      "controller",
      `GET /notifications — Returning ${paginatedNotifications.length} of ${totalCount} notifications`
    );

    return response;
  } catch (error) {
    await Log("backend", "error", "controller", `GET /notifications failed: ${error.message}`);
    throw error;
  }
}

/**
 * @param {Object} body 
 * @param {string} body.notificationID 
 * @returns {Promise<Object>} 
 */
async function markAsRead(body) {
  try {
    const { notificationID } = body;

    await Log("backend", "info", "controller", `POST /notifications/read — ID: ${notificationID}`);

    if (!notificationID) {
      await Log("backend", "warn", "controller", "Mark as read failed: missing notificationID");
      throw new Error("notificationID is required");
    }

    const notification = notificationStore.get(notificationID);
    if (!notification) {
      await Log("backend", "warn", "controller", `Notification ${notificationID} not found`);
      throw new Error("Notification not found");
    }

    if (notification.isRead) {
      await Log("backend", "debug", "controller", `Notification ${notificationID} already read`);
      return { message: "Already marked as read", notificationID };
    }

    notification.isRead = true;
    notification.readAt = new Date().toISOString();
    notificationStore.set(notificationID, notification);

    await Log(
      "backend",
      "info",
      "controller",
      `POST /notifications/read — Notification ${notificationID} marked as read`
    );

    return {
      message: "Marked as read",
      notificationID,
      readAt: notification.readAt,
    };
  } catch (error) {
    await Log("backend", "error", "controller", `POST /notifications/read failed: ${error.message}`);
    throw error;
  }
}

/**
 * @param {Object} body 
 * @param {number} body.studentID 
 * @param {string} body.type 
 * @param {string} body.message
 * @returns {Promise<Object>} 
 */
async function sendNotification(body) {
  try {
    const { studentID, type, message } = body;

    await Log(
      "backend",
      "info",
      "controller",
      `POST /notifications — studentID: ${studentID}, type: ${type}`
    );


    if (!studentID || !type || !message) {
      await Log("backend", "warn", "controller", "Send notification failed: missing required fields");
      throw new Error("studentID, type, and message are required");
    }

    const validTypes = ["Placement", "Result", "Event"];
    if (!validTypes.includes(type)) {
      await Log("backend", "warn", "controller", `Invalid notification type: ${type}`);
      throw new Error(`type must be one of: ${validTypes.join(", ")}`);
    }

    const priorityMap = { Placement: 1, Result: 2, Event: 3 };
    const notification = {
      id: generateUUID(),
      studentID,
      type,
      message,
      priority: priorityMap[type],
      isRead: false,
      createdAt: new Date().toISOString(),
    };

    notificationStore.set(notification.id, notification);
    notificationCounter++;

    await Log(
      "backend",
      "info",
      "controller",
      `POST /notifications — Created notification ${notification.id} (total: ${notificationCounter})`
    );

    return notification;
  } catch (error) {
    await Log("backend", "error", "controller", `POST /notifications failed: ${error.message}`);
    throw error;
  }
}

/**
 * @returns {Promise<void>}
 */
async function demonstrateEndpoints() {
  try {
    await Log("backend", "info", "domain", "=== REST API Endpoints Demonstration ===");


    await Log("backend", "info", "domain", "--- Sending sample notifications ---");
    const n1 = await sendNotification({ studentID: 1, type: "Placement", message: "Google hiring — SDE roles" });
    const n2 = await sendNotification({ studentID: 1, type: "Result", message: "Mid-sem results published" });
    const n3 = await sendNotification({ studentID: 1, type: "Event", message: "Tech Fest registration open" });
    const n4 = await sendNotification({ studentID: 1, type: "Placement", message: "Amazon hiring — Cloud Engineer" });

    await Log("backend", "info", "domain", "--- Fetching notifications ---");
    const allNotifications = await getNotifications({ page: 1, limit: 10 });
    console.log("\n📋 GET /notifications response:");
    console.log(JSON.stringify(allNotifications, null, 2));

    await Log("backend", "info", "domain", "--- Marking notification as read ---");
    const readResult = await markAsRead({ notificationID: n1.id });
    console.log("\n✅ POST /notifications/read response:");
    console.log(JSON.stringify(readResult, null, 2));

    await Log("backend", "info", "domain", "--- Fetching Placement notifications only ---");
    const placementOnly = await getNotifications({ page: 1, limit: 10, type: "Placement" });
    console.log("\n🏢 GET /notifications?type=Placement response:");
    console.log(JSON.stringify(placementOnly, null, 2));

    await Log("backend", "info", "domain", "=== REST API Demonstration Completed ===");
  } catch (error) {
    await Log("backend", "error", "domain", `Demonstration failed: ${error.message}`);
  }
}

module.exports = {
  getNotifications,
  markAsRead,
  sendNotification,
  demonstrateEndpoints,
};
