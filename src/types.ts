// Entity types
export type Partner = {
  id: number;
  slug: string;
  name: string;
  logo: string;
  homepageUrl: string;
  catalogs: number;
  courses: number;
  enrollments: number;
  certified: number;
};

export interface LearnerUser {
  username: string;
  fullName: string;
  email: string;
  lastLogin?: string;
}

export type Learner = {
  id: number;
  active: boolean;
  user: LearnerUser,
  inviteSentAt: string;
  acceptedAt: string;
  removedAt: string;
  enrollments: number;
  certified: number;
};

export interface LearnerStatus {
  user: LearnerUser;
  progress: number;
  hasCertificate: boolean;
}

export interface CourseRun {
  id: string;
  displayName: string;
  courseImageUrl: string | null;
  start: string | null;
  end: string | null;
  enrollmentStart: string | null;
  enrollmentEnd: string | null;
}

export interface Course {
  id: number;
  catalogId: number;
  position: number;
  enrollments: number;
  certified: number;
  completionRate: number;
  courseRun: CourseRun;
}

/**
 * Who sees and opens a catalog on the learner side. Self Enrollment cannot be on
 * for an `invitation_only` catalog (the manager API answers 400).
 */
export type CatalogVisibility = 'public' | 'link_only' | 'invitation_only';

export interface CatalogBase {
  id: string;
  name: string;
  slug: string;
  image: string | null;
  allowedEmailDomains: string[];
  isSelfEnrollment: boolean;
  visibility: CatalogVisibility;
  courseEnrollmentsLimit: number;
  userLimit: number;
  availableStartDate: string;
  availableEndDate: string;
  partnerId: number;
}

export interface CatalogStats {
  enrollments: number;
  certified: number;
  completionRate: number;
  courses: number;
  totalLearners: number;
  activeLearners: number;
  pendingInvitations: number;
}

export interface Catalog extends CatalogBase, CatalogStats {
  supportEmail: string | null;
  authorizationMessage: string | null;
  alternativeLink: string | null;
}

export type CatalogUpdateRequest = Partial<
Omit<Catalog, 'id' | 'slug' | 'enrollments' | 'certified' | 'completionRate' | 'courses' | 'partnerId'>
>;

export interface CourseOverview {
  id: string;
  displayName: string;
}

export interface CatalogCourseEnrollment {
  id: number;
  active: boolean;
  progress: number;
  hasCertificate: boolean;
  catalogCourse: number;
  user: Partial<Learner['user']>;
  courseOverview: CourseOverview;
}

export interface Invitation {
  id: number;
  catalogId: string;
  inviteEmail: string;
  invitedAt: string;
  acceptedAt: string | null;
  declinedAt: string | null;
  status: string;
}

export interface CatalogInvitation {
  id: number;
  inviteEmail: string;
  status: 'pending' | 'accepted' | 'declined' | 'removed' | 'cancelled';
  statusDisplay: string;
  isRegistered: boolean;
  username: string | null;
  fullName: string | null;
  invitedAt: string;
  resendCount: number;
  lastResentAt: string | null;
  acceptedAt: string | null;
  declinedAt: string | null;
  cancelledAt: string | null;
  removedAt: string | null;
  invitedBy: string | null;
}

export interface InvitationError {
  email: string;
  error: string;
}

// API response types
export interface PaginatedResponse<T> {
  next: string | null;
  previous: string | null;
  count: number;
  numPages: number;
  currentPage: number;
  start: number;
  results: T[];
}

export interface CatalogInviteResponse {
  invitations: Invitation[];
  createdCount: number;
  totalRequested: number;
  errors?: InvitationError[];
}

export interface CatalogBulkInviteResponse {
  taskId: string;
  status: string;
  result?: {
    successCount: number;
    failedCount: number;
    failed: InvitationError[];
    success: Invitation[];
    total: number;
  }
}

// Paragon types
export interface CellValue<T> {
  row: {
    original: T;
  };
}

interface Filter {
  id: string;
  value: string;
}
interface SortBy {
  id: string;
  desc: boolean;
}

interface Column {
  id: string;
  Header: string;
  accessor: string;
  Cell: React.ComponentType<{ row: CellValue<any> }>;
  Filter: React.ComponentType<{ column: Column }>;
  meta?: {
    searchIds?: string[];
  };
}

interface Header {
  id: string;
  Header: string;
}

export interface TableContext {
  state: {
    filters: Filter[];
    sortBy: SortBy[];
  };
  columns: Column[];
  headers: Header[];
  setAllFilters: (filters: Filter[]) => void;
  setAllSortBy: (sortBy: SortBy[]) => void;
  clearAllFilters: () => void;
  clearAllSortBy: () => void;
}
// Hooks types
export interface UseQueryResult<T> {
  data: T;
  isLoading: boolean;
  isError: boolean;
  error?: unknown;
  isSuccess: boolean;
}
