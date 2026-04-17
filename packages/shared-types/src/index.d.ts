export declare enum RoleCode {
    ADMIN = "ADMIN",
    OPERATOR = "OPERATOR",
    CUSTOMER = "CUSTOMER"
}
export declare enum OrderStatus {
    DRAFT = "DRAFT",
    PENDING_CONFIRMATION = "PENDING_CONFIRMATION",
    CONFIRMED = "CONFIRMED",
    SCHEDULED = "SCHEDULED",
    IN_PRODUCTION = "IN_PRODUCTION",
    READY_FOR_DISPATCH = "READY_FOR_DISPATCH",
    IN_TRANSIT = "IN_TRANSIT",
    DELIVERED = "DELIVERED",
    CANCELLED = "CANCELLED"
}
export declare enum OrderOrigin {
    WEBAPP = "WEBAPP",
    WHATSAPP = "WHATSAPP",
    MANUAL = "MANUAL",
    PRESENTIAL = "PRESENTIAL",
    REFERRED = "REFERRED",
    OTHER = "OTHER"
}
export declare enum CaptureMethod {
    SELF_SERVICE = "SELF_SERVICE",
    ASSISTED_BY_ADMIN = "ASSISTED_BY_ADMIN",
    ASSISTED_BY_OPERATOR = "ASSISTED_BY_OPERATOR"
}
export declare enum PaymentStatus {
    PENDING = "PENDING",
    PARTIAL = "PARTIAL",
    PAID = "PAID",
    REFUNDED = "REFUNDED",
    FAILED = "FAILED"
}
export declare enum AlertSeverity {
    LOW = "LOW",
    MEDIUM = "MEDIUM",
    HIGH = "HIGH",
    CRITICAL = "CRITICAL"
}
export declare enum ContactChannel {
    WHATSAPP = "WHATSAPP",
    PHONE = "PHONE",
    EMAIL = "EMAIL",
    INSTAGRAM = "INSTAGRAM",
    WEB = "WEB",
    IN_PERSON = "IN_PERSON",
    OTHER = "OTHER"
}
export declare enum FollowUpStatus {
    OPEN = "OPEN",
    IN_PROGRESS = "IN_PROGRESS",
    COMPLETED = "COMPLETED",
    CANCELLED = "CANCELLED"
}
export declare enum LotStatus {
    PLANNED = "PLANNED",
    IN_PRODUCTION = "IN_PRODUCTION",
    COMPLETED = "COMPLETED",
    QUARANTINED = "QUARANTINED",
    EXHAUSTED = "EXHAUSTED",
    EXPIRED = "EXPIRED"
}
export declare enum CustomerSegment {
    NEW = "NEW",
    ACTIVE = "ACTIVE",
    TO_CONTACT = "TO_CONTACT",
    AT_RISK = "AT_RISK",
    INACTIVE = "INACTIVE"
}
export interface AuthUser {
    id: string;
    email?: string | null;
    role: RoleCode;
    customerId?: string | null;
}
export interface PaginationQuery {
    page?: number;
    pageSize?: number;
    search?: string;
}
export interface PaginatedResult<T> {
    data: T[];
    meta: {
        page: number;
        pageSize: number;
        total: number;
        totalPages: number;
    };
}
export interface DailyOperationalSummary {
    pendingOrders: number;
    customersToContact: number;
    criticalStockItems: number;
    slowOrExpiringLots: number;
}
