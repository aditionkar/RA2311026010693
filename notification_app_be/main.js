
const { Log } = require("../logging_middleware/logger");
const { getTopNotifications, fetchNotifications, sortNotificationsByPriority } = require("./notificationService");
const { MinHeap, createNotificationComparator } = require("./priorityQueue");
const { demonstrateEndpoints } = require("./notificationController");
const NotificationCache = require("./notificationCache");
const { demonstrateQueueSystem } = require("./notificationQueue");


async function demonstratePriorityQueue() {
  await Log("backend", "info", "domain", "=== MinHeap Priority Queue Demo ===");

  const comparator = createNotificationComparator();
  const heap = new MinHeap(comparator);

  const sampleNotifications = [
    { ID: "1", Type: "Event", Message: "Tech Fest", Timestamp: "2026-05-01 10:00:00" },
    { ID: "2", Type: "Placement", Message: "Google hiring", Timestamp: "2026-05-01 09:00:00" },
    { ID: "3", Type: "Result", Message: "Mid-sem results", Timestamp: "2026-05-01 11:00:00" },
    { ID: "4", Type: "Placement", Message: "Amazon hiring", Timestamp: "2026-05-01 12:00:00" },
    { ID: "5", Type: "Event", Message: "Cultural Day", Timestamp: "2026-05-01 08:00:00" },
  ];

  console.log("\n📌 Input notifications (unsorted):");
  sampleNotifications.forEach((n) => {
    console.log(`   [${n.Type.padEnd(10)}] ${n.Message} — ${n.Timestamp}`);
  });

  heap.buildFromArray(sampleNotifications);
  const sorted = heap.extractTopK(sampleNotifications.length);

  console.log("\n✅ After MinHeap sort (Priority + Recency):");
  sorted.forEach((n, i) => {
    console.log(`   #${i + 1} [${n.Type.padEnd(10)}] ${n.Message} — ${n.Timestamp}`);
  });

  await Log("backend", "info", "domain", "MinHeap demo completed — Placement > Result > Event");
}


async function demonstrateCaching() {
  await Log("backend", "info", "domain", "=== Caching Layer Demo ===");

  const cache = await NotificationCache.create(30);


  const studentId = 1;


  let data = await cache.get(studentId, 1);
  console.log(`\n🔍 Cache GET (student ${studentId}, page 1): ${data ? "HIT" : "MISS"}`);


  const mockData = { notifications: [{ id: "1", message: "Test" }], page: 1 };
  await cache.set(studentId, 1, "all", mockData);
  console.log(`💾 Cache SET (student ${studentId}, page 1): stored`);


  data = await cache.get(studentId, 1, "all");
  console.log(`🔍 Cache GET (student ${studentId}, page 1): ${data ? "HIT ✅" : "MISS"}`);


  const invalidated = await cache.invalidateStudent(studentId);
  console.log(`🗑️  Cache INVALIDATE (student ${studentId}): ${invalidated} keys removed`);


  const stats = await cache.getStats();
  console.log(`📊 Cache Stats: ${JSON.stringify(stats)}`);

  await cache.clear();
  await Log("backend", "info", "domain", "Caching demo completed");
}


async function main() {
  console.log("\n" + "█".repeat(70));
  console.log("  CAMPUS NOTIFICATION SYSTEM — PART 2");
  console.log("  Student: Aditi Onkar (RA2311026010693)");
  console.log("█".repeat(70));

  try {

    console.log("\n\n" + "─".repeat(70));
    console.log("  STAGE 6: CODING TASK — Fetch + MinHeap Sort + Top 10");
    console.log("─".repeat(70));

    await Log("backend", "info", "domain", "Starting Stage 6: Coding Task");


    const topNotifications = await getTopNotifications();

    console.log("\n📋 Top 10 Notifications (JSON):");
    console.log(JSON.stringify(topNotifications, null, 2));

    console.log("\n\n" + "─".repeat(70));
    console.log("  DEMO: MinHeap Priority Queue Internals");
    console.log("─".repeat(70));

    await demonstratePriorityQueue();

    console.log("\n\n" + "─".repeat(70));
    console.log("  DEMO: REST API Endpoints (Stage 1)");
    console.log("─".repeat(70));

    await demonstrateEndpoints();


    console.log("\n\n" + "─".repeat(70));
    console.log("  DEMO: Caching Layer (Stage 4)");
    console.log("─".repeat(70));

    await demonstrateCaching();

    console.log("\n\n" + "─".repeat(70));
    console.log("  DEMO: Queue-Based Delivery (Stage 5)");
    console.log("─".repeat(70));

    await demonstrateQueueSystem();

    console.log("\n\n" + "█".repeat(70));
    console.log("  ✅ ALL STAGES COMPLETED SUCCESSFULLY");
    console.log("█".repeat(70));

    await Log("backend", "info", "domain", "Campus Notification System — All demos completed successfully");
  } catch (error) {
    console.error("\n❌ Fatal error:", error.message);
    await Log("backend", "fatal", "domain", `Campus Notification System failed: ${error.message}`);
    process.exit(1);
  }
}


if (require.main === module) {
  main();
}

module.exports = { main };
