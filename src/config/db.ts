import { Pool } from "pg";
import config from "./env";

export const pool = new Pool({
  connectionString: config.connection_string,
});

const initDB = async () => {
  try {
    await pool.query(`
            CREATE TABLE IF NOT EXISTS users(
                id SERIAL PRIMARY KEY,
                name VARCHAR(255) NOT NULL,
                email VARCHAR(255) UNIQUE NOT NULL,
                password VARCHAR(255) NOT NULL,
                role VARCHAR(20) NOT NULL DEFAULT 'attendee' CHECK (role IN ('attendee', 'organizer')),
                created_at TIMESTAMP NOT NULL DEFAULT NOW(),
                updated_at TIMESTAMP NOT NULL DEFAULT NOW()
            )`);
    await pool.query(`
            CREATE TABLE IF NOT EXISTS events(
                id SERIAL PRIMARY KEY,
                title VARCHAR(255) NOT NULL,
                description TEXT NOT NULL,
                category VARCHAR(255) NOT NULL,
                date TIMESTAMP NOT NULL,
                location VARCHAR(255) NOT NULL,
                total_seats INT CHECK (total_seats > 0) NOT NULL,
                available_seats INT CHECK (available_seats >= 0 AND available_seats <= total_seats) NOT NULL,
                price NUMERIC(10, 2) CHECK (price >= 0) NOT NULL,
                organizer_id INT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
                created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
                updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
            )`);
    await pool.query(`
            CREATE TABLE IF NOT EXISTS bookings(
                id SERIAL PRIMARY KEY,
                event_id INT NOT NULL REFERENCES events(id) ON DELETE CASCADE,
                attendee_id INT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
                tickets_booked INT CHECK (tickets_booked > 0) NOT NULL,
                total_price NUMERIC(10, 2) CHECK (total_price >= 0) NOT NULL,
                status VARCHAR(20) NOT NULL DEFAULT 'confirmed' 
                CHECK (status IN ('confirmed', 'cancelled')),
                created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
                updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
            )`);
  } catch (error) {
    console.error("Error initializing database:", error);
  }
};
export default initDB;
