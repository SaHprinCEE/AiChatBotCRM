import { createSlice } from '@reduxjs/toolkit';

const loadUserFromStorage = () => {
  try {
    const serializedState = localStorage.getItem('crm_user');
    if (serializedState === null) return undefined;
    const parsed = JSON.parse(serializedState);
    return { ...defaultUserState, ...parsed };
  } catch (err) {
    return undefined;
  }
};

const defaultUserState = {
  name: 'Rahul Kumar',
  email: 'rahul.kumar@pharma.com',
  role: 'Field Representative',
  territory: 'North India',
  notifications: { email: true, push: false },
  preferences: { theme: 'System Default', language: 'English' },
  emails: [
    {
      id: 1,
      from: 'CRM Pro System',
      subject: 'Welcome to CRM Pro!',
      body: 'Hi Prince,\n\nWelcome to your new AI-First CRM. Your account is ready.\n\nBest,\nAdmin',
      time: '10:30 AM',
      read: false
    }
  ]
};

const initialUserState = loadUserFromStorage() || defaultUserState;

const saveToStorage = (state) => {
  try {
    const serializedState = JSON.stringify(state);
    localStorage.setItem('crm_user', serializedState);
  } catch (err) {
    // Ignore write errors
  }
};

const userSlice = createSlice({
  name: 'user',
  initialState: initialUserState,
  reducers: {
    updateProfile: (state, action) => {
      state.name = action.payload.name;
      state.email = action.payload.email;
      state.territory = action.payload.territory;
      saveToStorage(state);
    },
    updateNotifications: (state, action) => {
      state.notifications = action.payload;
      saveToStorage(state);
    },
    updatePreferences: (state, action) => {
      state.preferences = action.payload;
      saveToStorage(state);
    },
    receiveEmail: (state, action) => {
      state.emails.unshift({
        id: Date.now(),
        from: action.payload.from || 'System',
        subject: action.payload.subject,
        body: action.payload.body,
        time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        read: false
      });
      saveToStorage(state);
    },
    markAllAsRead: (state) => {
      state.emails.forEach(e => e.read = true);
      saveToStorage(state);
    },
    deleteEmail: (state, action) => {
      state.emails = state.emails.filter(e => e.id !== action.payload);
      saveToStorage(state);
    }
  },
});

export const { updateProfile, updateNotifications, updatePreferences, receiveEmail, markAllAsRead, deleteEmail } = userSlice.actions;

export default userSlice.reducer;
