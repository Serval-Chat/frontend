import GlassSurface from '@/ui/effects/GlassSurface';
import { supportsSvgRefraction } from '@/ui/effects/glassSupport';

interface GlassLensProps {
    radius: number;
    frost?: number;
}

export const GlassLens = ({ radius, frost = 8 }: GlassLensProps) => (
    <GlassSurface
        blur={6}
        borderRadius={radius}
        distortionScale={-50}
        edge={12}
        frost={frost}
        height="100%"
        opacity={1}
        refraction={supportsSvgRefraction}
        style={{
            position: 'absolute',
            inset: 0,
            zIndex: -1,
            pointerEvents: 'none',
        }}
        width="100%"
        yChannel="B"
    />
);
