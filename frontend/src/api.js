/**
 * API Layer
 * =========
 * Every network call to the FastAPI backend goes through this file.
 *
 * WHY CENTRALISE THIS?
 * If a component calls axios directly, the base URL gets copy-pasted into
 * six files. Change the port and you break five of them. Here, the backend
 * URL lives in exactly one place.
 *
 * It also gives us one place to normalise errors. FastAPI returns errors as
 * { detail: "..." }, so we unwrap that once here instead of in every catch
 * block in the UI.
 */

import axios from "axios";

const BASE_URL =
  import.meta.env.VITE_API_URL || "http://127.0.0.1:8000";

const client = axios.create({
  baseURL: BASE_URL,
  timeout: 29000,
});

/** Pull a readable message out of a FastAPI error response. */
function toMessage(error) {
  if (error.response?.data?.detail) return error.response.data.detail;
  if (error.code === "ECONNABORTED") return "Request timed out.";
  if (error.message === "Network Error")
    return "Cannot reach the backend. Is uvicorn running on port 8000?";
  return error.message || "Something went wrong.";
}

/** GET /health */
export async function checkHealth() {
  try {
    const { data } = await client.get("/health");
    return data;
  } catch (error) {
    throw new Error(toMessage(error));
  }
}

/** POST /chat - send the complete stateless conversation history. */
export async function chat(messages) {
  try {
    const { data } = await client.post("/chat", { messages });
    return data;
  } catch (error) {
    throw new Error(toMessage(error));
  }
}
