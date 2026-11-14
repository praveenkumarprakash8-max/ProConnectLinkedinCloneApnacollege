import { createSlice } from "@reduxjs/toolkit";

import {
  getAboutUser,
  getAllUsers,
  getConnectionRequests,
  getMyConnectionRequest,
  getMutualConnections,
  loginUser,
  googleLoginUser,
  registerUser,
  removeConnection,
} from "../../action/authAction";

const initialState = {
  user: undefined,
  isError: false,
  isSuccess: false,
  isLoading: false,
  loggedIn: false,
  message: "",
  isTokenThere: false,
  profileFetched: false,
  connection: [],
  connectionRequest: [],
  all_users: [],
  all_profiles_fetch: false,

  // MUTUAL CONNECTIONS
  mutualConnections: [],
  mutualConnectionsCount: 0,
  mutualConnectionsLoading: false,
  mutualConnectionsError: false,
};

const authSlice = createSlice({
  name: "auth",
  initialState,

  reducers: {
    reset: () => initialState,

    handleLoginUser: (state) => {
      state.message = "hello";
    },

    emptyMessage: (state) => {
      state.message = "";
      state.isError = false;
      state.isSuccess = false;
    },

    setIsTokenThere: (state) => {
      state.isTokenThere = true;
    },

    setTokenIsNotThere: (state) => {
      state.isTokenThere = false;
    },
  },

  extraReducers: (builder) => {
    builder

      // NORMAL LOGIN
      .addCase(loginUser.pending, (state) => {
        state.isLoading = true;
        state.isError = false;
        state.isSuccess = false;
        state.message = "Logging you in...";
      })

      .addCase(loginUser.fulfilled, (state, action) => {
        state.isLoading = false;
        state.isError = false;
        state.isSuccess = true;
        state.loggedIn = true;
        state.isTokenThere = true;
        state.message = action.payload?.message || "Login successful.";
      })

      .addCase(loginUser.rejected, (state, action) => {
        state.isLoading = false;
        state.isError = true;
        state.isSuccess = false;
        state.loggedIn = false;
        state.message = action.payload?.message || "Login failed.";
      })

      // GOOGLE LOGIN
      .addCase(googleLoginUser.pending, (state) => {
        state.isLoading = true;
        state.isError = false;
        state.isSuccess = false;
        state.message = "Signing in with Google...";
      })

      .addCase(googleLoginUser.fulfilled, (state, action) => {
        state.isLoading = false;
        state.isError = false;
        state.isSuccess = true;
        state.loggedIn = true;
        state.isTokenThere = true;
        state.message = action.payload?.message || "Google login successful.";
      })

      .addCase(googleLoginUser.rejected, (state, action) => {
        state.isLoading = false;
        state.isError = true;
        state.isSuccess = false;
        state.loggedIn = false;
        state.message = action.payload?.message || "Google login failed.";
      })

      // REGISTER
      .addCase(registerUser.pending, (state) => {
        state.isLoading = true;
        state.isError = false;
        state.isSuccess = false;
        state.message = "Creating your account...";
      })

      .addCase(registerUser.fulfilled, (state, action) => {
        state.isLoading = false;
        state.isError = false;
        state.isSuccess = true;
        state.loggedIn = false;
        state.isTokenThere = false;

        state.message = {
          message:
            action.payload?.message ||
            "Account created successfully. Please verify your email.",
          emailSent: action.payload?.emailSent ?? false,
        };
      })

      .addCase(registerUser.rejected, (state, action) => {
        state.isLoading = false;
        state.isError = true;
        state.isSuccess = false;
        state.loggedIn = false;
        state.message = action.payload?.message || "Registration failed.";
      })

      // GET AUTHENTICATED USER
      .addCase(getAboutUser.fulfilled, (state, action) => {
        state.isLoading = false;
        state.isError = false;
        state.profileFetched = true;
        state.user = action.payload?.profile;
      })

      // GET ALL USERS
      .addCase(getAllUsers.fulfilled, (state, action) => {
        state.isLoading = false;
        state.isError = false;
        state.all_profiles_fetch = true;

        state.all_users =
          action.payload?.profiles ||
          action.payload?.profile ||
          action.payload ||
          [];
      })

      // CONNECTION REQUESTS
      .addCase(getConnectionRequests.fulfilled, (state, action) => {
        state.connection = action.payload;
      })

      .addCase(getConnectionRequests.rejected, (state, action) => {
        state.message =
          action.payload?.message || "Unable to fetch connection requests.";
      })

      // MY CONNECTIONS
      .addCase(getMyConnectionRequest.fulfilled, (state, action) => {
        state.connectionRequest = action.payload;
      })

      .addCase(getMyConnectionRequest.rejected, (state, action) => {
        state.message =
          action.payload?.message || "Unable to fetch your connections.";
      })

      // REMOVE CONNECTION
      .addCase(removeConnection.pending, (state) => {
        state.isLoading = true;
        state.isError = false;
        state.isSuccess = false;
        state.message = "Removing connection...";
      })

      .addCase(removeConnection.fulfilled, (state, action) => {
        state.isLoading = false;
        state.isError = false;
        state.isSuccess = true;
        state.message =
          action.payload?.message || "Connection removed successfully.";
      })

      .addCase(removeConnection.rejected, (state, action) => {
        state.isLoading = false;
        state.isError = true;
        state.isSuccess = false;
        state.message =
          action.payload?.message || "Unable to remove connection.";
      })

      // MUTUAL CONNECTIONS
      .addCase(getMutualConnections.pending, (state) => {
        state.mutualConnectionsLoading = true;
        state.mutualConnectionsError = false;
        state.mutualConnections = [];
        state.mutualConnectionsCount = 0;
      })

      .addCase(getMutualConnections.fulfilled, (state, action) => {
        state.mutualConnectionsLoading = false;
        state.mutualConnectionsError = false;

        state.mutualConnections = action.payload?.mutualConnections || [];

        state.mutualConnectionsCount = action.payload?.count || 0;
      })

      .addCase(getMutualConnections.rejected, (state) => {
        state.mutualConnectionsLoading = false;
        state.mutualConnectionsError = true;
        state.mutualConnections = [];
        state.mutualConnectionsCount = 0;
      });
  },
});

export const {
  reset,
  handleLoginUser,
  emptyMessage,
  setIsTokenThere,
  setTokenIsNotThere,
} = authSlice.actions;

export default authSlice.reducer;
