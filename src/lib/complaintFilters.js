import { getMunicipalityByCityId } from '../data/wardsData';

export function getIssueMunicipalityId(issue) {
  return issue.municipalityId || getMunicipalityByCityId(issue.city)?.id || '';
}

export function getIssueWardNo(issue) {
  if (issue.wardNo != null && issue.wardNo !== '') return Number(issue.wardNo);
  const match = /ward\s*(\d+)/i.exec(issue.ward || '');
  return match ? Number(match[1]) : null;
}

export function normalizeCategory(category) {
  return category === 'overcharge_flag' ? 'parking_overcharge' : category;
}

export function filterComplaints(issues, { municipalityId = 'all', wardNo = '', category = 'all' } = {}) {
  const ward = wardNo === '' || wardNo == null ? null : Number(wardNo);
  return issues.filter((issue) => {
    if (municipalityId !== 'all' && getIssueMunicipalityId(issue) !== municipalityId) return false;
    if (ward != null && !Number.isNaN(ward) && getIssueWardNo(issue) !== ward) return false;
    if (category !== 'all' && normalizeCategory(issue.category) !== category) return false;
    return true;
  });
}