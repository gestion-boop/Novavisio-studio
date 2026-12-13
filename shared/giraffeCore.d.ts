export type GiraffeLink =
  | {kind: 'tour'; tourId: string; url: string}
  | {kind: 'dashboard'; projectId: string; workspace: string; url: string}
  | {kind: 'other'; url: string};
export declare function parseGiraffeLink(raw: string): GiraffeLink | null;
export type GiraffeTourMeta = {
  title: string; thumbnailUrl: string; storageBase: string;
  workspace: string; projectId: string; protectedTour: boolean;
};
export declare function giraffeTourMeta(html: string): GiraffeTourMeta;
export declare const GIRAFFE_SPHERE_STYLE: {
  sphere: boolean; iconSize: number; sphereRimColor: string;
  sphereRimIntensity: number; sphereZoom: number; sphereBounce: number; sphereRipple: number;
};
export type GiraffeSphereHotspot = {
  id: string; type: 'navigation'; title: string; text: string; target: string;
  yaw: number; pitch: number; sphere: boolean; iconSize: number; sphereRimColor: string;
  sphereRimIntensity: number; sphereZoom: number; sphereBounce: number; sphereRipple: number;
};
export declare function giraffeSphereHotspots(
  scenes: Array<{id: string; name: string}>,
): GiraffeSphereHotspot[][];
