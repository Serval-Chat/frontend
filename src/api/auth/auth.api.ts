import { apiClient } from '@/api/client';

import type {
    ChangeLoginRequest,
    ChangeLoginResponse,
    ChangePasswordRequest,
    ChangePasswordResponse,
    ConfirmPasswordResetRequest,
    ConfirmPasswordResetResponse,
    DesktopAuthorizeResponse,
    DesktopTokenRequest,
    DesktopTokenResponse,
    LoginRequest,
    LoginResponse,
    LogoutResponse,
    RegisterRequest,
    RegisterResponse,
    RequestPasswordResetRequest,
    RequestPasswordResetResponse,
    RevokeSessionsResponse,
    SessionListResponse,
    TotpSensitiveActionRequest,
    TotpSetupConfirmRequest,
    TotpSetupConfirmResponse,
    TotpSetupResponse,
    UpdateSessionIpResponse,
    VerifyTwoFactorRequest,
} from './auth.types';

export const authApi = {
    desktopAuthorize: (challenge: string): Promise<DesktopAuthorizeResponse> =>
        apiClient
            .post<DesktopAuthorizeResponse>('/api/v1/auth/desktop/authorize', {
                challenge,
            })
            .then((r): DesktopAuthorizeResponse => r.data),

    desktopToken: (data: DesktopTokenRequest): Promise<DesktopTokenResponse> =>
        apiClient
            .post<DesktopTokenResponse>('/api/v1/auth/desktop/token', data)
            .then((r): DesktopTokenResponse => r.data),

    login: (data: LoginRequest): Promise<LoginResponse> =>
        apiClient
            .post<LoginResponse>('/api/v1/auth/login', data)
            .then((r): LoginResponse => r.data),

    register: (data: RegisterRequest): Promise<RegisterResponse> =>
        apiClient
            .post<RegisterResponse>('/api/v1/auth/register', data)
            .then((r): RegisterResponse => r.data),

    changePassword: (
        data: ChangePasswordRequest,
    ): Promise<ChangePasswordResponse> =>
        apiClient
            .patch<ChangePasswordResponse>('/api/v1/auth/password', data)
            .then((r): ChangePasswordResponse => r.data),

    changeLogin: (data: ChangeLoginRequest): Promise<ChangeLoginResponse> =>
        apiClient
            .patch<ChangeLoginResponse>('/api/v1/auth/login', data)
            .then((r): ChangeLoginResponse => r.data),

    requestPasswordReset: (
        data: RequestPasswordResetRequest,
    ): Promise<RequestPasswordResetResponse> =>
        apiClient
            .post<RequestPasswordResetResponse>(
                '/api/v1/auth/password/reset',
                data,
            )
            .then((r): RequestPasswordResetResponse => r.data),

    confirmPasswordReset: (
        data: ConfirmPasswordResetRequest,
    ): Promise<ConfirmPasswordResetResponse> =>
        apiClient
            .post<ConfirmPasswordResetResponse>(
                '/api/v1/auth/password/reset/confirm',
                data,
            )
            .then((r): ConfirmPasswordResetResponse => r.data),

    verifyTwoFactor: (data: VerifyTwoFactorRequest): Promise<LoginResponse> =>
        apiClient
            .post<LoginResponse>('/api/v1/auth/2fa/verify', data)
            .then((r): LoginResponse => r.data),

    setupTwoFactor: (): Promise<TotpSetupResponse> =>
        apiClient
            .post<TotpSetupResponse>('/api/v1/auth/2fa/setup')
            .then((r): TotpSetupResponse => r.data),

    confirmTwoFactorSetup: (
        data: TotpSetupConfirmRequest,
    ): Promise<TotpSetupConfirmResponse> =>
        apiClient
            .post<TotpSetupConfirmResponse>(
                '/api/v1/auth/2fa/setup/confirm',
                data,
            )
            .then((r): TotpSetupConfirmResponse => r.data),

    regenerateBackupCodes: (
        data: TotpSensitiveActionRequest,
    ): Promise<TotpSetupConfirmResponse> =>
        apiClient
            .post<TotpSetupConfirmResponse>(
                '/api/v1/auth/2fa/backup-codes/regenerate',
                data,
            )
            .then((r): TotpSetupConfirmResponse => r.data),

    disableTwoFactor: (
        data: TotpSensitiveActionRequest,
    ): Promise<{ message: string }> =>
        apiClient
            .post<{ message: string }>('/api/v1/auth/2fa/disable', data)
            .then((r): { message: string } => r.data),

    listSessions: (): Promise<SessionListResponse> =>
        apiClient
            .get<SessionListResponse>('/api/v1/auth/sessions')
            .then((r): SessionListResponse => r.data),

    revokeSession: (sessionId: string): Promise<RevokeSessionsResponse> =>
        apiClient
            .delete<RevokeSessionsResponse>(
                `/api/v1/auth/sessions/${sessionId}`,
            )
            .then((r): RevokeSessionsResponse => r.data),

    revokeOtherSessions: (): Promise<RevokeSessionsResponse> =>
        apiClient
            .delete<RevokeSessionsResponse>('/api/v1/auth/sessions/others')
            .then((r): RevokeSessionsResponse => r.data),

    logout: (): Promise<LogoutResponse> =>
        apiClient
            .post<LogoutResponse>('/api/v1/auth/logout')
            .then((r): LogoutResponse => r.data),

    updateSessionIp: (
        sessionId: string,
        ip: string,
    ): Promise<UpdateSessionIpResponse> =>
        apiClient
            .patch<UpdateSessionIpResponse>(
                `/api/v1/auth/sessions/${sessionId}/ip`,
                { ip },
            )
            .then((r): UpdateSessionIpResponse => r.data),
};
