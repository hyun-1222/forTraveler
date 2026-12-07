export { AuthProvider, profileQueryKey, useAuth, useProfile } from './AuthContext'
export { guessCountry, guessCountryFromBrowser } from './guessCountry'
export { RequireAuth, PublicOnly } from './guards'
export { LocalAuth, memoryStore, type KeyValueStore } from './local/LocalAuth'
export { createProfile, ensureProfile, getProfile, profilesTable, updateProfile, type Profile } from './profile'
export { profileSchema, type ProfileFormInput, type ProfileFormValues } from './schema'
export { authRoutes } from './routes'
export { createAuthService, userIdGetter } from './service'
export { signUpWithProfile, type UserCreatedHook } from './signup'
export {
  AuthError,
  authErrorMessage,
  type AuthErrorCode,
  type AuthEvent,
  type AuthService,
  type AuthUser,
  type SignUpProfileInput,
} from './types'
