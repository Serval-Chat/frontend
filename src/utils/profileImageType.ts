export type ProfileImageType =
    | 'avatar'
    | 'banner'
    | 'server-banner'
    | 'emoji'
    | 'role-icon'
    | 'badge-icon'
    | 'sticker';

export const isSquareImageType = (type: ProfileImageType): boolean =>
    type === 'avatar' ||
    type === 'emoji' ||
    type === 'role-icon' ||
    type === 'badge-icon';
