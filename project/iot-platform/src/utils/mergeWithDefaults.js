/**
 * Deep merges `target` with `defaults`, filling in any missing fields.
 *
 * Rules:
 *  - Primitive fields: added if absent in target, never overwritten.
 *  - Nested objects: recursively filled.
 *  - Arrays listed in `options.arrayKeys`: keyed merge — items missing from target
 *    are appended from defaults; existing items' missing sub-fields are also filled.
 *  - All other arrays: left untouched (user-managed lists like Schedule, StorageList).
 *
 * @param {object} target  - Config object returned by the backend (mutated in-place).
 * @param {object} defaults - Default config used as the source of truth.
 * @param {object} [options]
 * @param {Record<string, string>} [options.arrayKeys]
 *   Maps array field names to the property used as the unique item key.
 *   e.g. { ReletEvent: 'EventID', Action: 'AIIoTType' }
 * @returns {object} The mutated target.
 */
export function mergeWithDefaults(target, defaults, options = {}) {
    const { arrayKeys = {} } = options

    if (!target || typeof target !== 'object' || Array.isArray(target)) return target

    for (const key of Object.keys(defaults)) {
        const defaultVal = defaults[key]

        if (!(key in target) || target[key] === null || target[key] === undefined) {
            target[key] = JSON.parse(JSON.stringify(defaultVal))
            continue
        }

        const targetVal = target[key]

        if (Array.isArray(defaultVal)) {
            if (!Array.isArray(targetVal)) {
                target[key] = JSON.parse(JSON.stringify(defaultVal))
                continue
            }

            const idField = arrayKeys[key]
            if (idField) {
                const existingKeys = new Set(targetVal.map(item => item[idField] != null ? String(item[idField]) : null).filter(k => k !== null))
                for (const defaultItem of defaultVal) {
                    const defaultKey = defaultItem[idField] != null ? String(defaultItem[idField]) : null
                    if (defaultKey === null) continue
                    if (!existingKeys.has(defaultKey)) {
                        targetVal.push(JSON.parse(JSON.stringify(defaultItem)))
                    }
                }
                for (const targetItem of targetVal) {
                    const targetKey = targetItem[idField] != null ? String(targetItem[idField]) : null
                    if (targetKey === null) continue
                    const defaultItem = defaultVal.find(
                        d => d[idField] != null && String(d[idField]) === targetKey
                    )
                    if (defaultItem) mergeWithDefaults(targetItem, defaultItem, options)
                }
            }
        } else if (defaultVal !== null && typeof defaultVal === 'object') {
            if (targetVal !== null && typeof targetVal === 'object' && !Array.isArray(targetVal)) {
                mergeWithDefaults(targetVal, defaultVal, options)
            }
        }
    }

    return target
}
