import { geo } from "@tokuly/api";
import { api } from "#/lib/api";

export { footprintKeys, regionName } from "@tokuly/core/footprints";

export const footprintClient = () => api().service(geo.FootprintService);
export const importClient = () => api().service(geo.ImportService);
/** Places, for the suggestions an import brings (adding one, dropping one). */
export const placeClient = () => api().service(geo.PlaceService);
