import { ShieldAlert } from 'lucide-react';

import { Button } from '@/ui/primitives/Button';
import { Modal } from '@/ui/primitives/Modal';
import { Text } from '@/ui/primitives/Text';

interface ConfirmLinkModalProps {
    isOpen: boolean;
    onClose: () => void;
    onConfirm: () => void;
    url: string;
}

/**
 * @description Modal that asks the user to confirm opening an external link.
 */
export const ConfirmLinkModal = ({
    isOpen,
    onClose,
    onConfirm,
    url,
}: ConfirmLinkModalProps) => (
    <Modal
        isOpen={isOpen}
        showCloseButton={false}
        title="External Link"
        zIndex={10_000}
        onClose={onClose}
    >
        <div className="space-y-6">
            <div className="glass flex items-start gap-4 rounded-xl border border-border-subtle bg-bg-subtle p-4">
                <div className="shrink-0 rounded-lg bg-yellow-500/10 p-2 text-yellow-500">
                    <ShieldAlert size={24} />
                </div>
                <div className="space-y-1">
                    <Text as="p" weight="semibold">
                        You are leaving Serchat
                    </Text>
                    <Text size="sm" variant="muted">
                        This link will take you to an external website. Always
                        be careful when clicking links from people you don't
                        trust.
                    </Text>
                </div>
            </div>

            <div className="space-y-2">
                <Text
                    size="xs"
                    transform="uppercase"
                    variant="muted"
                    weight="bold"
                >
                    Destination
                </Text>
                <div className="glass rounded-lg border border-border-subtle bg-background p-3 font-mono text-xs break-all text-primary">
                    {url}
                </div>
            </div>

            <div className="flex flex-col gap-3 pt-2 sm:flex-row">
                <Button
                    className="flex-1 gap-2 sm:order-2"
                    variant="success"
                    onClick={onConfirm}
                >
                    Visit Website
                </Button>
                <Button className="flex-1 sm:order-1" onClick={onClose}>
                    Go Back
                </Button>
            </div>
        </div>
    </Modal>
);
