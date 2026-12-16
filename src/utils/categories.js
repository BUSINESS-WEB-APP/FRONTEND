export const MAIN_SECTIONS = [
  { key: 'men', label: 'Men' },
  { key: 'women', label: 'Women' },
  { key: 'unisex', label: 'Unisex' },
];

export const VALID_SECTION_KEYS = ['men', 'women', 'unisex'];

export function isUnisexEnabled(settings) {
  return settings?.homepageSections?.showUnisex === true;
}

export function getActiveMainSections(settings) {
  return isUnisexEnabled(settings)
    ? MAIN_SECTIONS
    : MAIN_SECTIONS.filter((s) => s.key !== 'unisex');
}

export function getCategorySections(category) {
  if (!category || !Array.isArray(category.sections) || category.sections.length === 0) {
    return VALID_SECTION_KEYS;
  }
  const clean = category.sections.filter((s) => VALID_SECTION_KEYS.includes(s));
  return clean.length > 0 ? clean : VALID_SECTION_KEYS;
}

export function categoryMatchesSection(category, section) {
  if (!section || section === 'all') return true;
  return getCategorySections(category).includes(section);
}

export function formatSectionLabel(section) {
  if (section === 'women') return 'Women';
  if (section === 'unisex') return 'Unisex';
  return 'Men';
}
