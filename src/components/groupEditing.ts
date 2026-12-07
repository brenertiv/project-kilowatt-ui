/**
 * Groups an Admin creates, edits and deletes in `ScopePicker`'s Edit Groups (`GroupEditing`) and `GroupsDialog`: the
 * draft the form saves, its errors, and a validator an app can hand to `GroupEditing.validate`.
 */

/** A group as the form saves it: its whole membership, not a difference. No `id` for a new group. */
export type GroupDraft = {
  /** The group's id; none for a new group. */
  id?: string;
  /** The group's name. */
  name: string;
  /** The properties in the group, by id. */
  propertyIds: string[];
  /** The group's type, the client's label for it (Fund, Region). */
  label?: string;
  /** The top-level group it sits under, for a sub-group. */
  parentId?: string;
};

/** The form's errors, each the message its field shows. */
export type GroupErrors = { name?: string; properties?: string; label?: string; parentId?: string };

/** A group as the validator reads it. */
type KnownGroup = { id: string; name: string; propertyIds: string[]; parentId?: string };

/** Names compare without case or extra spaces, so "East  coast" and "East Coast" are the same name. */
export const sameGroupName = (a: string, b: string) => normalise(a) === normalise(b);
const normalise = (text: string) => text.trim().replace(/\s+/g, ' ').toLowerCase();

/**
 * A group needs a name, unique in the Company, a type, and at least one property. A parent must be a top-level group other
 * than itself, a group with sub-groups can't take one (two levels at most), and a sub-group's properties are its parent's.
 *
 * @summary Validates a group draft against the Company's groups.
 * @import import { validateGroup } from 'src/components/groupEditing';
 */
export function validateGroup(draft: GroupDraft, groups: KnownGroup[]): GroupErrors {
  const errors: GroupErrors = {};
  if (!draft.name.trim()) errors.name = 'Give the group a name';
  else if (groups.some((g) => g.id !== draft.id && sameGroupName(g.name, draft.name))) errors.name = 'A group with this name already exists';
  if (draft.label !== undefined && !draft.label.trim()) errors.label = 'Choose a type';
  if (draft.propertyIds.length === 0) errors.properties = 'Choose at least one property';
  if (draft.parentId) {
    const parent = groups.find((g) => g.id === draft.parentId);
    if (!parent || parent.id === draft.id || parent.parentId) errors.parentId = 'Choose a top-level group';
    else if (draft.id && groups.some((g) => g.parentId === draft.id)) errors.parentId = 'A group with sub-groups can’t sit under another';
    else if (draft.propertyIds.some((id) => !parent.propertyIds.includes(id))) errors.properties = `Choose only properties in ${parent.name}`;
  }
  return errors;
}

/** Whether a draft has any error. */
export const hasGroupErrors = (errors: GroupErrors) => Boolean(errors.name || errors.properties || errors.label || errors.parentId);
