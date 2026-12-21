
import { request } from "@/utils/request.js";

export function getLanguageList() {
    return request.Get("/enterpriseClient/productmanage/upgrade/language");
}
