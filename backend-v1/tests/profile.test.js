import request from "supertest";
import app from "../app.js";

describe("Profile API", () => {
  let token;

  beforeAll(async () => {
    const email = `profile${Date.now()}@example.com`;
    const password = "Test@123456";

    const response = await request(app)
      .post("/api/auth/register")
      .send({
        email,
        password
      });

    token = response.body.data.token;
  });

  test("should get current user profile", async () => {
    const response = await request(app)
      .get("/api/profile")
      .set("Authorization", `Bearer ${token}`);

    expect(response.statusCode).toBe(200);

    expect(response.body.success).toBe(true);

    expect(response.body.data).toHaveProperty("email");
  });

  test("should update current user profile", async () => {
    const response = await request(app)
      .put("/api/profile")
      .set("Authorization", `Bearer ${token}`)
      .send({
        name: "FinSight User",
        currency: "USD"
      });

    expect(response.statusCode).toBe(200);

    expect(response.body.success).toBe(true);

    expect(response.body.data.name).toBe(
      "FinSight User"
    );
    expect(response.body.data.currency).toBe("USD");
  });

  test("should reject profile request without token", async () => {
    const response = await request(app)
      .get("/api/profile");

    expect(response.statusCode).toBe(401);

    expect(response.body.success).toBe(false);
  });

  test("should prevent changing account currency after recording transactions", async () => {
    const registration = await request(app)
      .post("/api/auth/register")
      .send({
        email: `profile-currency-${Date.now()}@example.com`,
        password: "Test@123456"
      });
    const transactionToken = registration.body.data.token;

    await request(app)
      .post("/api/expenses")
      .set("Authorization", `Bearer ${transactionToken}`)
      .send({
        amount: 100,
        category: "Food",
        date: new Date().toISOString()
      });
    await request(app)
      .post("/api/income")
      .set("Authorization", `Bearer ${transactionToken}`)
      .send({
        amount: 1000,
        category: "Salary",
        date: new Date().toISOString()
      });

    const response = await request(app)
      .put("/api/profile")
      .set("Authorization", `Bearer ${transactionToken}`)
      .send({ currency: "USD" });

    expect(response.statusCode).toBe(409);
    expect(response.body.message).toMatch(/saved amounts are not converted/);
  });
});