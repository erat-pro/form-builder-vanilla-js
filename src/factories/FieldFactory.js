import { getSchema } from "./FieldSchemas.js";
import { createId } from "../utils/id.js";

export class FieldFactory {
  create(type) {
    const schema = getSchema(type);
    if (!schema) throw new Error(`Unknown field type: ${type}`);

    return {
      id: createId(),
      type,
      ...structuredClone(schema.defaults),
    };
  }

  isKnownType(type) {
    return Boolean(getSchema(type));
  }
}
