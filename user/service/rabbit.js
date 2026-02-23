const amqp = require("amqplib");

const RABBITMQ_URL = process.env.RABBIT_URL || "amqp://localhost";

let connection, channel;

async function connect(retries = 5, delay = 3000) {
  for (let i = 1; i <= retries; i++) {
    try {
      connection = await amqp.connect(RABBITMQ_URL);
      channel = await connection.createChannel();
      console.log("Connected to RabbitMQ");
      connection.on("error", (err) => {
        console.error("RabbitMQ connection error:", err.message);
        channel = null;
      });
      connection.on("close", () => {
        console.warn("RabbitMQ connection closed. Reconnecting...");
        channel = null;
        setTimeout(() => connect(), delay);
      });
      return;
    } catch (err) {
      console.error(
        `RabbitMQ connect attempt ${i}/${retries} failed: ${err.message}`,
      );
      if (i < retries) await new Promise((res) => setTimeout(res, delay));
    }
  }
  console.error(
    "Could not connect to RabbitMQ after all retries. Continuing without it.",
  );
}

async function subscribeToQueue(queueName, callback) {
  if (!channel) await connect();
  if (!channel) {
    console.error(
      `RabbitMQ unavailable — cannot subscribe to queue: ${queueName}`,
    );
    return;
  }
  await channel.assertQueue(queueName);
  channel.consume(queueName, (message) => {
    callback(message.content.toString());
    channel.ack(message);
  });
}

async function publishToQueue(queueName, data) {
  if (!channel) await connect();
  if (!channel) {
    console.error(
      `RabbitMQ unavailable — cannot publish to queue: ${queueName}`,
    );
    return;
  }
  await channel.assertQueue(queueName);
  channel.sendToQueue(queueName, Buffer.from(data));
}

module.exports = {
  subscribeToQueue,
  publishToQueue,
  connect,
};
