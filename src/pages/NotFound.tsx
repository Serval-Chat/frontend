import { CenteredPage } from '@/app/layout/CenteredPage';
import { PageWrapper } from '@/app/layout/PageWrapper';
import { Heading } from '@/ui/primitives/Heading';
import { Link } from '@/ui/primitives/Link';
import { Text } from '@/ui/primitives/Text';
import { VerticalSpacer } from '@/ui/primitives/VerticalSpacer';

/**
 * @description 404 Not Found page
 */
export const NotFound = () => (
    <CenteredPage>
        <PageWrapper>
            <Heading className="text-4xl text-foreground/90" variant="page">
                404
            </Heading>
            <VerticalSpacer verticalSpace={16} />
            <Text as="p" className="font-medium">
                Page not found
            </Text>
            <Link className="mt-xl inline-block text-sm font-medium" to="/">
                Go back home
            </Link>
        </PageWrapper>
    </CenteredPage>
);
