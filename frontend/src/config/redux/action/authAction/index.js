import { createAsyncThunk } from "@reduxjs/toolkit";

import { bffClient } from "../../../index.jsx";

export const loginUser = createAsyncThunk(
  "user/login",
  async (user, thunkAPI) => {
    try {
      const response = await bffClient.post("/auth/login", {
        email: user.email,
        password: user.password,
      });

      return thunkAPI.fulfillWithValue(response.data);
    } catch (error) {
      return thunkAPI.rejectWithValue(
        error.response?.data || {
          message: error.message || "Login failed.",
        },
      );
    }
  },
);

export const googleLoginUser = createAsyncThunk(
  "user/googleLogin",
  async (credential, thunkAPI) => {
    try {
      const response = await bffClient.post("/auth/google", {
        credential,
      });

      return thunkAPI.fulfillWithValue(response.data);
    } catch (error) {
      return thunkAPI.rejectWithValue(
        error.response?.data || {
          message: error.message || "Google login failed.",
        },
      );
    }
  },
);

export const registerUser = createAsyncThunk(
  "user/register",
  async (user, thunkAPI) => {
    try {
      const response = await bffClient.post("/auth/register", {
        name: user.name,
        username: user.username,
        email: user.email,
        password: user.password,
      });

      return thunkAPI.fulfillWithValue(response.data);
    } catch (error) {
      return thunkAPI.rejectWithValue(
        error.response?.data || {
          message: error.message || "Registration failed.",
        },
      );
    }
  },
);

export const resendVerificationEmail = createAsyncThunk(
  "user/resendVerificationEmail",
  async (email, thunkAPI) => {
    try {
      const response = await bffClient.post("/auth/resend-verification-email", {
        email: email.trim().toLowerCase(),
      });

      return thunkAPI.fulfillWithValue(response.data);
    } catch (error) {
      return thunkAPI.rejectWithValue(
        error.response?.data || {
          message: error.message || "Unable to resend verification email.",
        },
      );
    }
  },
);

export const getAboutUser = createAsyncThunk(
  "user/getAboutUser",
  async (_, thunkAPI) => {
    try {
      const response = await bffClient.get("/auth/me");

      return thunkAPI.fulfillWithValue(response.data);
    } catch (error) {
      return thunkAPI.rejectWithValue(
        error.response?.data || {
          message: error.message || "Unable to fetch profile.",
        },
      );
    }
  },
);

export const getAllUsers = createAsyncThunk(
  "user/getAllUsers",
  async (_, thunkAPI) => {
    try {
      const response = await bffClient.get("/user/get-all-users");

      return thunkAPI.fulfillWithValue(response.data);
    } catch (error) {
      return thunkAPI.rejectWithValue(
        error.response?.data || {
          message: "Unable to fetch users.",
        },
      );
    }
  },
);

export const sendConnectionRequest = createAsyncThunk(
  "user/sendConnectionRequest",
  async (user, thunkAPI) => {
    try {
      const response = await bffClient.post("/user/send-connection-request", {
        connectionId: user.user_id,
      });

      thunkAPI.dispatch(getConnectionRequests());

      return thunkAPI.fulfillWithValue(response.data);
    } catch (error) {
      return thunkAPI.rejectWithValue(
        error.response?.data || {
          message: error.message || "Unable to send connection request.",
        },
      );
    }
  },
);

export const getConnectionRequests = createAsyncThunk(
  "user/getConnectionRequests",
  async (_, thunkAPI) => {
    try {
      const response = await bffClient.get("/user/get-connection-requests");

      return thunkAPI.fulfillWithValue(response.data.connections);
    } catch (error) {
      return thunkAPI.rejectWithValue(
        error.response?.data || {
          message: "Unable to fetch connection requests.",
        },
      );
    }
  },
);

export const getMyConnectionRequest = createAsyncThunk(
  "user/getMyConnectionRequest",
  async (_, thunkAPI) => {
    try {
      const response = await bffClient.get("/user/my-connections");

      return thunkAPI.fulfillWithValue(response.data);
    } catch (error) {
      return thunkAPI.rejectWithValue(
        error.response?.data || {
          message: "Unable to fetch your connections.",
        },
      );
    }
  },
);

export const acceptConnection = createAsyncThunk(
  "user/acceptConnection",
  async (user, thunkAPI) => {
    try {
      const response = await bffClient.post("/user/accept-connection-request", {
        connectionId: user.connectionId,
        accept_type: user.action,
      });

      thunkAPI.dispatch(getConnectionRequests());
      thunkAPI.dispatch(getMyConnectionRequest());

      return thunkAPI.fulfillWithValue(response.data);
    } catch (error) {
      return thunkAPI.rejectWithValue(
        error.response?.data || {
          message: "Unable to update connection request.",
        },
      );
    }
  },
);

export const removeConnection = createAsyncThunk(
  "user/removeConnection",
  async (connectedUserId, thunkAPI) => {
    try {
      const response = await bffClient.post("/user/remove_connection", {
        connectedUserId,
      });

      // Connections list refresh karo
      thunkAPI.dispatch(getMyConnectionRequest());

      return thunkAPI.fulfillWithValue(response.data);
    } catch (error) {
      return thunkAPI.rejectWithValue(
        error.response?.data || {
          message: error.message || "Unable to remove connection.",
        },
      );
    }
  },
);

export const getMutualConnections = createAsyncThunk(
  "user/getMutualConnections",
  async (userId, thunkAPI) => {
    try {
      const response = await bffClient.get("/user/mutual_connections", {
        params: { userId },
      });

      return thunkAPI.fulfillWithValue(response.data);
    } catch (error) {
      return thunkAPI.rejectWithValue(
        error.response?.data || {
          message: error.message || "Unable to fetch mutual connections.",
        },
      );
    }
  },
);
