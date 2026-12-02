// Code families from https://developers.cloudflare.com/turnstile/troubleshooting/client-side-errors/error-codes/
const MISCONFIGURED_CODES = new Set([
    '110100',
    '110110',
    '110200',
    '110420',
    '110430',
    '400020',
    '400070',
]);

const describe = (code: string): string => {
    if (MISCONFIGURED_CODES.has(code)) {
        return "The security check isn't set up for this app, so signing in from here won't work right now.";
    }
    if (code === '110500' || code === '110510') {
        return "Your browser isn't supported by the security check.";
    }
    if (code.startsWith('1106') || code === '200100') {
        return "The security check timed out. Make sure your device's clock is correct, then try again.";
    }
    if (code === '200500') {
        return "The security check couldn't load. An extension or network filter may be blocking challenges.cloudflare.com.";
    }
    return 'The security check failed. Try again, or try another network.';
};

export const describeTurnstileError = (code: string): string =>
    `${describe(code)} (error ${code})`;

export const TURNSTILE_SCRIPT_LOAD_ERROR =
    "The security check couldn't load. Check your connection, or whether something is blocking challenges.cloudflare.com.";

export const TURNSTILE_TIMEOUT_ERROR =
    'The security check timed out. Please complete it again.';

export const TURNSTILE_UNSUPPORTED_ERROR =
    "Your browser isn't supported by the security check.";
