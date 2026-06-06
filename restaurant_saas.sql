-- phpMyAdmin SQL Dump
-- version 5.2.1
-- https://www.phpmyadmin.net/
--
-- Máy chủ: 127.0.0.1
-- Thời gian đã tạo: Th5 10, 2026 lúc 05:10 PM
-- Phiên bản máy phục vụ: 10.4.32-MariaDB
-- Phiên bản PHP: 8.0.30

SET SQL_MODE = "NO_AUTO_VALUE_ON_ZERO";
START TRANSACTION;
SET time_zone = "+00:00";


/*!40101 SET @OLD_CHARACTER_SET_CLIENT=@@CHARACTER_SET_CLIENT */;
/*!40101 SET @OLD_CHARACTER_SET_RESULTS=@@CHARACTER_SET_RESULTS */;
/*!40101 SET @OLD_COLLATION_CONNECTION=@@COLLATION_CONNECTION */;
/*!40101 SET NAMES utf8mb4 */;

--
-- Cơ sở dữ liệu: `restaurant_saas`
--

-- --------------------------------------------------------

--
-- Cấu trúc bảng cho bảng `allowance_policies`
--

CREATE TABLE `allowance_policies` (
  `id` varchar(191) NOT NULL,
  `tenantId` varchar(191) NOT NULL,
  `name` varchar(100) NOT NULL,
  `type` varchar(50) NOT NULL,
  `amount` double NOT NULL,
  `condition` longtext CHARACTER SET utf8mb4 COLLATE utf8mb4_bin DEFAULT NULL CHECK (json_valid(`condition`)),
  `isActive` tinyint(1) NOT NULL DEFAULT 1,
  `createdAt` datetime(3) NOT NULL DEFAULT current_timestamp(3),
  `updatedAt` datetime(3) NOT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- --------------------------------------------------------

--
-- Cấu trúc bảng cho bảng `attendance`
--

CREATE TABLE `attendance` (
  `id` varchar(191) NOT NULL,
  `tenantId` varchar(191) NOT NULL,
  `userId` varchar(191) NOT NULL,
  `shiftId` varchar(191) DEFAULT NULL,
  `date` date NOT NULL,
  `checkInAt` datetime(3) DEFAULT NULL,
  `checkOutAt` datetime(3) DEFAULT NULL,
  `checkInIp` varchar(50) DEFAULT NULL,
  `checkInGps` varchar(100) DEFAULT NULL,
  `checkInDevice` varchar(255) DEFAULT NULL,
  `totalMinutes` int(11) NOT NULL DEFAULT 0,
  `lateMinutes` int(11) NOT NULL DEFAULT 0,
  `status` enum('ON_TIME','LATE','ABSENT','EXCUSED','AUTO_CHECKOUT') NOT NULL DEFAULT 'ON_TIME',
  `isAutoCheckout` tinyint(1) NOT NULL DEFAULT 0,
  `note` varchar(500) DEFAULT NULL,
  `editedById` varchar(191) DEFAULT NULL,
  `editedAt` datetime(3) DEFAULT NULL,
  `editReason` varchar(500) DEFAULT NULL,
  `createdAt` datetime(3) NOT NULL DEFAULT current_timestamp(3),
  `updatedAt` datetime(3) NOT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- --------------------------------------------------------

--
-- Cấu trúc bảng cho bảng `audit_logs`
--

CREATE TABLE `audit_logs` (
  `id` varchar(191) NOT NULL,
  `tenantId` varchar(191) DEFAULT NULL,
  `userId` varchar(191) DEFAULT NULL,
  `userRole` enum('SYSTEM_OWNER','ADMIN','MANAGER','STAFF','KITCHEN') DEFAULT NULL,
  `action` enum('LOGIN','LOGOUT','CREATE','UPDATE','DELETE','VIEW','APPROVE','REJECT','LOCK','UNLOCK','PAYROLL_CONFIRM','ATTENDANCE_EDIT','ORDER_CANCEL','QR_RESET','RENEW_SERVICE','RESET_PASSWORD','REVOKE_DEVICE','STOCK_IMPORT') NOT NULL,
  `entity` varchar(100) DEFAULT NULL,
  `entityId` varchar(100) DEFAULT NULL,
  `oldData` longtext CHARACTER SET utf8mb4 COLLATE utf8mb4_bin DEFAULT NULL CHECK (json_valid(`oldData`)),
  `newData` longtext CHARACTER SET utf8mb4 COLLATE utf8mb4_bin DEFAULT NULL CHECK (json_valid(`newData`)),
  `ip` varchar(50) DEFAULT NULL,
  `userAgent` varchar(500) DEFAULT NULL,
  `createdAt` datetime(3) NOT NULL DEFAULT current_timestamp(3)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- --------------------------------------------------------

--
-- Cấu trúc bảng cho bảng `chat_groups`
--

CREATE TABLE `chat_groups` (
  `id` varchar(191) NOT NULL,
  `tenantId` varchar(191) NOT NULL,
  `name` varchar(100) DEFAULT NULL,
  `isDirect` tinyint(1) NOT NULL DEFAULT 0,
  `createdById` varchar(191) DEFAULT NULL,
  `createdAt` datetime(3) NOT NULL DEFAULT current_timestamp(3),
  `updatedAt` datetime(3) NOT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- --------------------------------------------------------

--
-- Cấu trúc bảng cho bảng `chat_members`
--

CREATE TABLE `chat_members` (
  `groupId` varchar(191) NOT NULL,
  `userId` varchar(191) NOT NULL,
  `role` varchar(191) NOT NULL DEFAULT 'member',
  `isAdmin` tinyint(1) NOT NULL DEFAULT 0,
  `joinedAt` datetime(3) NOT NULL DEFAULT current_timestamp(3)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- --------------------------------------------------------

--
-- Cấu trúc bảng cho bảng `chat_messages`
--

CREATE TABLE `chat_messages` (
  `id` varchar(191) NOT NULL,
  `groupId` varchar(191) NOT NULL,
  `tenantId` varchar(191) NOT NULL,
  `senderId` varchar(191) NOT NULL,
  `content` text NOT NULL,
  `fileUrl` varchar(500) DEFAULT NULL,
  `fileType` varchar(50) DEFAULT NULL,
  `isPinned` tinyint(1) NOT NULL DEFAULT 0,
  `isDeleted` tinyint(1) NOT NULL DEFAULT 0,
  `createdAt` datetime(3) NOT NULL DEFAULT current_timestamp(3),
  `updatedAt` datetime(3) NOT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- --------------------------------------------------------

--
-- Cấu trúc bảng cho bảng `customers`
--

CREATE TABLE `customers` (
  `id` varchar(191) NOT NULL,
  `tenantId` varchar(191) NOT NULL,
  `name` varchar(255) NOT NULL,
  `phone` varchar(20) NOT NULL,
  `visitCount` int(11) NOT NULL DEFAULT 0,
  `totalSpent` double NOT NULL DEFAULT 0,
  `createdAt` datetime(3) NOT NULL DEFAULT current_timestamp(3),
  `updatedAt` datetime(3) NOT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- --------------------------------------------------------

--
-- Cấu trúc bảng cho bảng `deduction_policies`
--

CREATE TABLE `deduction_policies` (
  `id` varchar(191) NOT NULL,
  `tenantId` varchar(191) NOT NULL,
  `name` varchar(100) NOT NULL,
  `type` varchar(50) NOT NULL,
  `amount` double NOT NULL,
  `thresholdMinutes` int(11) NOT NULL DEFAULT 0,
  `isActive` tinyint(1) NOT NULL DEFAULT 1,
  `createdAt` datetime(3) NOT NULL DEFAULT current_timestamp(3),
  `updatedAt` datetime(3) NOT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- --------------------------------------------------------

--
-- Cấu trúc bảng cho bảng `device_sessions`
--

CREATE TABLE `device_sessions` (
  `id` varchar(191) NOT NULL,
  `userId` varchar(191) NOT NULL,
  `tenantId` varchar(191) DEFAULT NULL,
  `deviceId` varchar(255) NOT NULL,
  `deviceName` varchar(255) DEFAULT NULL,
  `userAgent` text DEFAULT NULL,
  `os` varchar(100) DEFAULT NULL,
  `ip` varchar(50) DEFAULT NULL,
  `status` enum('TRUSTED','REVOKED') NOT NULL DEFAULT 'TRUSTED',
  `lastSeenAt` datetime(3) NOT NULL DEFAULT current_timestamp(3),
  `createdAt` datetime(3) NOT NULL DEFAULT current_timestamp(3)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- --------------------------------------------------------

--
-- Cấu trúc bảng cho bảng `inventory_imports`
--

CREATE TABLE `inventory_imports` (
  `id` varchar(191) NOT NULL,
  `tenantId` varchar(191) NOT NULL,
  `supplierId` varchar(191) DEFAULT NULL,
  `invoiceRef` varchar(100) DEFAULT NULL,
  `importDate` datetime(3) NOT NULL,
  `totalCost` double NOT NULL DEFAULT 0,
  `note` text DEFAULT NULL,
  `createdById` varchar(191) DEFAULT NULL,
  `createdAt` datetime(3) NOT NULL DEFAULT current_timestamp(3),
  `updatedAt` datetime(3) NOT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- --------------------------------------------------------

--
-- Cấu trúc bảng cho bảng `inventory_import_lines`
--

CREATE TABLE `inventory_import_lines` (
  `id` varchar(191) NOT NULL,
  `importId` varchar(191) NOT NULL,
  `inventoryItemId` varchar(191) NOT NULL,
  `quantity` double NOT NULL,
  `unitCost` double NOT NULL,
  `totalCost` double NOT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- --------------------------------------------------------

--
-- Cấu trúc bảng cho bảng `inventory_items`
--

CREATE TABLE `inventory_items` (
  `id` varchar(191) NOT NULL,
  `tenantId` varchar(191) NOT NULL,
  `name` varchar(255) NOT NULL,
  `unit` varchar(50) NOT NULL,
  `category` varchar(100) NOT NULL,
  `imageUrl` varchar(500) DEFAULT NULL,
  `currentStock` double NOT NULL DEFAULT 0,
  `minStockAlert` double NOT NULL DEFAULT 0,
  `avgCostPrice` double NOT NULL DEFAULT 0,
  `sellingPrice` double NOT NULL DEFAULT 0,
  `status` enum('IN_STOCK','LOW_STOCK','OUT_OF_STOCK','OVERSTOCKED') NOT NULL DEFAULT 'IN_STOCK',
  `isActive` tinyint(1) NOT NULL DEFAULT 1,
  `createdAt` datetime(3) NOT NULL DEFAULT current_timestamp(3),
  `updatedAt` datetime(3) NOT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- --------------------------------------------------------

--
-- Cấu trúc bảng cho bảng `leave_requests`
--

CREATE TABLE `leave_requests` (
  `id` varchar(191) NOT NULL,
  `tenantId` varchar(191) NOT NULL,
  `userId` varchar(191) NOT NULL,
  `date` date NOT NULL,
  `session` varchar(20) NOT NULL,
  `reason` text NOT NULL,
  `status` enum('PENDING','APPROVED','REJECTED') NOT NULL DEFAULT 'PENDING',
  `approvedById` varchar(191) DEFAULT NULL,
  `approvedNote` varchar(500) DEFAULT NULL,
  `approvedAt` datetime(3) DEFAULT NULL,
  `createdAt` datetime(3) NOT NULL DEFAULT current_timestamp(3),
  `updatedAt` datetime(3) NOT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- --------------------------------------------------------

--
-- Cấu trúc bảng cho bảng `menu_categories`
--

CREATE TABLE `menu_categories` (
  `id` varchar(191) NOT NULL,
  `tenantId` varchar(191) NOT NULL,
  `name` varchar(100) NOT NULL,
  `sortOrder` int(11) NOT NULL DEFAULT 0,
  `isActive` tinyint(1) NOT NULL DEFAULT 1,
  `createdAt` datetime(3) NOT NULL DEFAULT current_timestamp(3),
  `updatedAt` datetime(3) NOT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- --------------------------------------------------------

--
-- Cấu trúc bảng cho bảng `menu_items`
--

CREATE TABLE `menu_items` (
  `id` varchar(191) NOT NULL,
  `tenantId` varchar(191) NOT NULL,
  `categoryId` varchar(191) NOT NULL,
  `name` varchar(255) NOT NULL,
  `description` text DEFAULT NULL,
  `imageUrl` varchar(500) DEFAULT NULL,
  `price` double NOT NULL,
  `costPrice` double NOT NULL DEFAULT 0,
  `unit` varchar(50) DEFAULT NULL,
  `isAvailable` tinyint(1) NOT NULL DEFAULT 1,
  `isHidden` tinyint(1) NOT NULL DEFAULT 0,
  `sortOrder` int(11) NOT NULL DEFAULT 0,
  `inventoryItemId` varchar(191) DEFAULT NULL,
  `createdAt` datetime(3) NOT NULL DEFAULT current_timestamp(3),
  `updatedAt` datetime(3) NOT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- --------------------------------------------------------

--
-- Cấu trúc bảng cho bảng `notifications`
--

CREATE TABLE `notifications` (
  `id` varchar(191) NOT NULL,
  `tenantId` varchar(191) DEFAULT NULL,
  `type` enum('ORDER_NEW','ORDER_CONFIRMED','ORDER_REJECTED','DISH_DONE','STAFF_LATE','LEAVE_REQUEST','INVENTORY_LOW','DEVICE_UNKNOWN','SERVICE_EXPIRING','SYSTEM_BROADCAST','CHAT_MESSAGE') NOT NULL,
  `title` varchar(255) NOT NULL,
  `body` text NOT NULL,
  `data` longtext CHARACTER SET utf8mb4 COLLATE utf8mb4_bin DEFAULT NULL CHECK (json_valid(`data`)),
  `scheduledAt` datetime(3) DEFAULT NULL,
  `sentAt` datetime(3) DEFAULT NULL,
  `createdAt` datetime(3) NOT NULL DEFAULT current_timestamp(3)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- --------------------------------------------------------

--
-- Cấu trúc bảng cho bảng `one_time_codes`
--

CREATE TABLE `one_time_codes` (
  `id` varchar(191) NOT NULL,
  `tenantId` varchar(191) NOT NULL,
  `code` varchar(20) NOT NULL,
  `createdById` varchar(191) NOT NULL,
  `targetRole` enum('SYSTEM_OWNER','ADMIN','MANAGER','STAFF','KITCHEN') NOT NULL,
  `purpose` varchar(50) NOT NULL,
  `usedAt` datetime(3) DEFAULT NULL,
  `expiresAt` datetime(3) NOT NULL,
  `isRevoked` tinyint(1) NOT NULL DEFAULT 0,
  `createdAt` datetime(3) NOT NULL DEFAULT current_timestamp(3)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- --------------------------------------------------------

--
-- Cấu trúc bảng cho bảng `operational_costs`
--

CREATE TABLE `operational_costs` (
  `id` varchar(191) NOT NULL,
  `tenantId` varchar(191) NOT NULL,
  `name` varchar(255) NOT NULL,
  `amount` double NOT NULL,
  `period` varchar(7) NOT NULL,
  `category` varchar(100) NOT NULL,
  `note` varchar(500) DEFAULT NULL,
  `createdAt` datetime(3) NOT NULL DEFAULT current_timestamp(3),
  `updatedAt` datetime(3) NOT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- --------------------------------------------------------

--
-- Cấu trúc bảng cho bảng `orders`
--

CREATE TABLE `orders` (
  `id` varchar(191) NOT NULL,
  `tenantId` varchar(191) NOT NULL,
  `tableId` varchar(191) NOT NULL,
  `customerId` varchar(191) DEFAULT NULL,
  `customerName` varchar(255) DEFAULT NULL,
  `customerPhone` varchar(20) DEFAULT NULL,
  `type` enum('QR_ORDER','MANUAL') NOT NULL DEFAULT 'QR_ORDER',
  `status` enum('PENDING_CONFIRMATION','CONFIRMED','IN_PROGRESS','COMPLETED','CANCELLED','REJECTED') NOT NULL DEFAULT 'PENDING_CONFIRMATION',
  `note` text DEFAULT NULL,
  `subtotal` double NOT NULL DEFAULT 0,
  `vatAmount` double NOT NULL DEFAULT 0,
  `serviceCharge` double NOT NULL DEFAULT 0,
  `discountAmount` double NOT NULL DEFAULT 0,
  `discountNote` varchar(255) DEFAULT NULL,
  `totalAmount` double NOT NULL DEFAULT 0,
  `isFree` tinyint(1) NOT NULL DEFAULT 0,
  `confirmedAt` datetime(3) DEFAULT NULL,
  `completedAt` datetime(3) DEFAULT NULL,
  `cancelledAt` datetime(3) DEFAULT NULL,
  `cancelReason` varchar(500) DEFAULT NULL,
  `createdById` varchar(191) DEFAULT NULL,
  `confirmedById` varchar(191) DEFAULT NULL,
  `sessionToken` varchar(255) DEFAULT NULL,
  `createdAt` datetime(3) NOT NULL DEFAULT current_timestamp(3),
  `updatedAt` datetime(3) NOT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- --------------------------------------------------------

--
-- Cấu trúc bảng cho bảng `order_items`
--

CREATE TABLE `order_items` (
  `id` varchar(191) NOT NULL,
  `orderId` varchar(191) NOT NULL,
  `menuItemId` varchar(191) NOT NULL,
  `menuItemName` varchar(255) NOT NULL,
  `menuItemPrice` double NOT NULL,
  `quantity` int(11) NOT NULL,
  `note` text DEFAULT NULL,
  `status` enum('PENDING','COOKING','DONE','CANCELLED') NOT NULL DEFAULT 'PENDING',
  `discountAmt` double NOT NULL DEFAULT 0,
  `isFree` tinyint(1) NOT NULL DEFAULT 0,
  `cookingAt` datetime(3) DEFAULT NULL,
  `doneAt` datetime(3) DEFAULT NULL,
  `cancelledAt` datetime(3) DEFAULT NULL,
  `cancelReason` varchar(500) DEFAULT NULL,
  `createdAt` datetime(3) NOT NULL DEFAULT current_timestamp(3),
  `updatedAt` datetime(3) NOT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- --------------------------------------------------------

--
-- Cấu trúc bảng cho bảng `payment_history`
--

CREATE TABLE `payment_history` (
  `id` varchar(191) NOT NULL,
  `tenantId` varchar(191) NOT NULL,
  `amount` double NOT NULL,
  `period` varchar(7) NOT NULL,
  `plan` enum('BASIC','PRO','ENTERPRISE') NOT NULL,
  `note` varchar(500) DEFAULT NULL,
  `performedById` varchar(191) DEFAULT NULL,
  `createdAt` datetime(3) NOT NULL DEFAULT current_timestamp(3)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- --------------------------------------------------------

--
-- Cấu trúc bảng cho bảng `payrolls`
--

CREATE TABLE `payrolls` (
  `id` varchar(191) NOT NULL,
  `tenantId` varchar(191) NOT NULL,
  `userId` varchar(191) NOT NULL,
  `period` varchar(7) NOT NULL,
  `method` enum('HOURLY','SHIFT') NOT NULL,
  `totalHours` double NOT NULL DEFAULT 0,
  `totalShifts` int(11) NOT NULL DEFAULT 0,
  `baseSalary` double NOT NULL DEFAULT 0,
  `overtimePay` double NOT NULL DEFAULT 0,
  `weekendPay` double NOT NULL DEFAULT 0,
  `holidayPay` double NOT NULL DEFAULT 0,
  `allowances` double NOT NULL DEFAULT 0,
  `deductions` double NOT NULL DEFAULT 0,
  `violations` double NOT NULL DEFAULT 0,
  `manualAdj` double NOT NULL DEFAULT 0,
  `manualNote` varchar(500) DEFAULT NULL,
  `netSalary` double NOT NULL DEFAULT 0,
  `status` enum('DRAFT','CONFIRMED','PAID') NOT NULL DEFAULT 'DRAFT',
  `confirmedById` varchar(191) DEFAULT NULL,
  `confirmedAt` datetime(3) DEFAULT NULL,
  `createdAt` datetime(3) NOT NULL DEFAULT current_timestamp(3),
  `updatedAt` datetime(3) NOT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- --------------------------------------------------------

--
-- Cấu trúc bảng cho bảng `payroll_items`
--

CREATE TABLE `payroll_items` (
  `id` varchar(191) NOT NULL,
  `payrollId` varchar(191) NOT NULL,
  `userId` varchar(191) NOT NULL,
  `type` varchar(50) NOT NULL,
  `label` varchar(255) NOT NULL,
  `amount` double NOT NULL,
  `note` varchar(500) DEFAULT NULL,
  `createdAt` datetime(3) NOT NULL DEFAULT current_timestamp(3)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- --------------------------------------------------------

--
-- Cấu trúc bảng cho bảng `refresh_tokens`
--

CREATE TABLE `refresh_tokens` (
  `id` varchar(191) NOT NULL,
  `userId` varchar(191) NOT NULL,
  `token` varchar(500) NOT NULL,
  `deviceId` varchar(255) DEFAULT NULL,
  `expiresAt` datetime(3) NOT NULL,
  `revokedAt` datetime(3) DEFAULT NULL,
  `createdAt` datetime(3) NOT NULL DEFAULT current_timestamp(3)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- --------------------------------------------------------

--
-- Cấu trúc bảng cho bảng `shifts`
--

CREATE TABLE `shifts` (
  `id` varchar(191) NOT NULL,
  `tenantId` varchar(191) NOT NULL,
  `name` varchar(100) NOT NULL,
  `startTime` varchar(5) NOT NULL,
  `endTime` varchar(5) NOT NULL,
  `fixedSalary` double NOT NULL DEFAULT 0,
  `isActive` tinyint(1) NOT NULL DEFAULT 1,
  `createdAt` datetime(3) NOT NULL DEFAULT current_timestamp(3),
  `updatedAt` datetime(3) NOT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- --------------------------------------------------------

--
-- Cấu trúc bảng cho bảng `suppliers`
--

CREATE TABLE `suppliers` (
  `id` varchar(191) NOT NULL,
  `tenantId` varchar(191) NOT NULL,
  `name` varchar(255) NOT NULL,
  `phone` varchar(20) DEFAULT NULL,
  `email` varchar(255) DEFAULT NULL,
  `address` varchar(500) DEFAULT NULL,
  `isActive` tinyint(1) NOT NULL DEFAULT 1,
  `createdAt` datetime(3) NOT NULL DEFAULT current_timestamp(3),
  `updatedAt` datetime(3) NOT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- --------------------------------------------------------

--
-- Cấu trúc bảng cho bảng `tables`
--

CREATE TABLE `tables` (
  `id` varchar(191) NOT NULL,
  `tenantId` varchar(191) NOT NULL,
  `name` varchar(100) NOT NULL,
  `location` varchar(255) DEFAULT NULL,
  `capacity` int(11) NOT NULL DEFAULT 4,
  `status` enum('EMPTY','SERVING','BILLING','CLEANING','RESERVED') NOT NULL DEFAULT 'EMPTY',
  `isHidden` tinyint(1) NOT NULL DEFAULT 0,
  `qrToken` varchar(191) NOT NULL,
  `qrResetAt` datetime(3) DEFAULT NULL,
  `defaultItems` longtext CHARACTER SET utf8mb4 COLLATE utf8mb4_bin DEFAULT NULL CHECK (json_valid(`defaultItems`)),
  `defaultEnabled` tinyint(1) NOT NULL DEFAULT 0,
  `createdAt` datetime(3) NOT NULL DEFAULT current_timestamp(3),
  `updatedAt` datetime(3) NOT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- --------------------------------------------------------

--
-- Cấu trúc bảng cho bảng `table_groups`
--

CREATE TABLE `table_groups` (
  `id` varchar(191) NOT NULL,
  `tenantId` varchar(191) NOT NULL,
  `name` varchar(100) NOT NULL,
  `createdAt` datetime(3) NOT NULL DEFAULT current_timestamp(3)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- --------------------------------------------------------

--
-- Cấu trúc bảng cho bảng `table_group_members`
--

CREATE TABLE `table_group_members` (
  `tableGroupId` varchar(191) NOT NULL,
  `tableId` varchar(191) NOT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- --------------------------------------------------------

--
-- Cấu trúc bảng cho bảng `tenants`
--

CREATE TABLE `tenants` (
  `id` varchar(191) NOT NULL,
  `name` varchar(255) NOT NULL,
  `slug` varchar(100) NOT NULL,
  `logoUrl` varchar(500) DEFAULT NULL,
  `bannerUrl` varchar(500) DEFAULT NULL,
  `primaryColor` varchar(20) DEFAULT '#6366f1',
  `brandName` varchar(255) DEFAULT NULL,
  `phone` varchar(20) DEFAULT NULL,
  `address` varchar(500) DEFAULT NULL,
  `status` enum('ACTIVE','SUSPENDED','EXPIRED','DELETED') NOT NULL DEFAULT 'ACTIVE',
  `plan` enum('BASIC','PRO','ENTERPRISE') NOT NULL DEFAULT 'BASIC',
  `serviceStartAt` datetime(3) NOT NULL,
  `serviceEndAt` datetime(3) NOT NULL,
  `timezone` varchar(50) NOT NULL DEFAULT 'Asia/Ho_Chi_Minh',
  `currency` varchar(10) NOT NULL DEFAULT 'VND',
  `vatRate` double NOT NULL DEFAULT 0.1,
  `serviceCharge` double NOT NULL DEFAULT 0,
  `wifiIpWhitelist` longtext CHARACTER SET utf8mb4 COLLATE utf8mb4_bin DEFAULT NULL CHECK (json_valid(`wifiIpWhitelist`)),
  `createdAt` datetime(3) NOT NULL DEFAULT current_timestamp(3),
  `updatedAt` datetime(3) NOT NULL,
  `deletedAt` datetime(3) DEFAULT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- --------------------------------------------------------

--
-- Cấu trúc bảng cho bảng `users`
--

CREATE TABLE `users` (
  `id` varchar(191) NOT NULL,
  `tenantId` varchar(191) DEFAULT NULL,
  `email` varchar(255) DEFAULT NULL,
  `phone` varchar(20) DEFAULT NULL,
  `passwordHash` varchar(255) NOT NULL,
  `fullName` varchar(255) NOT NULL,
  `role` enum('SYSTEM_OWNER','ADMIN','MANAGER','STAFF','KITCHEN') NOT NULL DEFAULT 'STAFF',
  `avatarUrl` varchar(500) DEFAULT NULL,
  `isActive` tinyint(1) NOT NULL DEFAULT 1,
  `isLocked` tinyint(1) NOT NULL DEFAULT 0,
  `lockedUntil` datetime(3) DEFAULT NULL,
  `loginAttempts` int(11) NOT NULL DEFAULT 0,
  `mustChangePass` tinyint(1) NOT NULL DEFAULT 1,
  `startDate` datetime(3) DEFAULT NULL,
  `baseSalary` double NOT NULL DEFAULT 0,
  `hourlyRate` double NOT NULL DEFAULT 0,
  `payrollMethod` enum('HOURLY','SHIFT') NOT NULL DEFAULT 'HOURLY',
  `defaultShiftId` varchar(191) DEFAULT NULL,
  `fcmToken` varchar(500) DEFAULT NULL,
  `lastLoginAt` datetime(3) DEFAULT NULL,
  `lastLoginIp` varchar(50) DEFAULT NULL,
  `createdAt` datetime(3) NOT NULL DEFAULT current_timestamp(3),
  `updatedAt` datetime(3) NOT NULL,
  `deletedAt` datetime(3) DEFAULT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- --------------------------------------------------------

--
-- Cấu trúc bảng cho bảng `user_notifications`
--

CREATE TABLE `user_notifications` (
  `id` varchar(191) NOT NULL,
  `notificationId` varchar(191) NOT NULL,
  `userId` varchar(191) NOT NULL,
  `isRead` tinyint(1) NOT NULL DEFAULT 0,
  `readAt` datetime(3) DEFAULT NULL,
  `createdAt` datetime(3) NOT NULL DEFAULT current_timestamp(3)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

--
-- Chỉ mục cho các bảng đã đổ
--

--
-- Chỉ mục cho bảng `allowance_policies`
--
ALTER TABLE `allowance_policies`
  ADD PRIMARY KEY (`id`),
  ADD KEY `allowance_policies_tenantId_idx` (`tenantId`);

--
-- Chỉ mục cho bảng `attendance`
--
ALTER TABLE `attendance`
  ADD PRIMARY KEY (`id`),
  ADD UNIQUE KEY `attendance_userId_date_key` (`userId`,`date`),
  ADD KEY `attendance_tenantId_date_idx` (`tenantId`,`date`),
  ADD KEY `attendance_tenantId_userId_idx` (`tenantId`,`userId`),
  ADD KEY `attendance_shiftId_fkey` (`shiftId`);

--
-- Chỉ mục cho bảng `audit_logs`
--
ALTER TABLE `audit_logs`
  ADD PRIMARY KEY (`id`),
  ADD KEY `audit_logs_tenantId_createdAt_idx` (`tenantId`,`createdAt`),
  ADD KEY `audit_logs_userId_idx` (`userId`),
  ADD KEY `audit_logs_entity_entityId_idx` (`entity`,`entityId`);

--
-- Chỉ mục cho bảng `chat_groups`
--
ALTER TABLE `chat_groups`
  ADD PRIMARY KEY (`id`),
  ADD KEY `chat_groups_tenantId_idx` (`tenantId`);

--
-- Chỉ mục cho bảng `chat_members`
--
ALTER TABLE `chat_members`
  ADD PRIMARY KEY (`groupId`,`userId`),
  ADD KEY `chat_members_userId_fkey` (`userId`);

--
-- Chỉ mục cho bảng `chat_messages`
--
ALTER TABLE `chat_messages`
  ADD PRIMARY KEY (`id`),
  ADD KEY `chat_messages_groupId_createdAt_idx` (`groupId`,`createdAt`),
  ADD KEY `chat_messages_tenantId_idx` (`tenantId`),
  ADD KEY `chat_messages_senderId_fkey` (`senderId`);

--
-- Chỉ mục cho bảng `customers`
--
ALTER TABLE `customers`
  ADD PRIMARY KEY (`id`),
  ADD UNIQUE KEY `customers_tenantId_phone_key` (`tenantId`,`phone`),
  ADD KEY `customers_tenantId_idx` (`tenantId`);

--
-- Chỉ mục cho bảng `deduction_policies`
--
ALTER TABLE `deduction_policies`
  ADD PRIMARY KEY (`id`),
  ADD KEY `deduction_policies_tenantId_idx` (`tenantId`);

--
-- Chỉ mục cho bảng `device_sessions`
--
ALTER TABLE `device_sessions`
  ADD PRIMARY KEY (`id`),
  ADD UNIQUE KEY `device_sessions_userId_deviceId_key` (`userId`,`deviceId`),
  ADD KEY `device_sessions_userId_idx` (`userId`),
  ADD KEY `device_sessions_tenantId_fkey` (`tenantId`);

--
-- Chỉ mục cho bảng `inventory_imports`
--
ALTER TABLE `inventory_imports`
  ADD PRIMARY KEY (`id`),
  ADD KEY `inventory_imports_tenantId_importDate_idx` (`tenantId`,`importDate`),
  ADD KEY `inventory_imports_supplierId_fkey` (`supplierId`);

--
-- Chỉ mục cho bảng `inventory_import_lines`
--
ALTER TABLE `inventory_import_lines`
  ADD PRIMARY KEY (`id`),
  ADD KEY `inventory_import_lines_importId_idx` (`importId`),
  ADD KEY `inventory_import_lines_inventoryItemId_fkey` (`inventoryItemId`);

--
-- Chỉ mục cho bảng `inventory_items`
--
ALTER TABLE `inventory_items`
  ADD PRIMARY KEY (`id`),
  ADD KEY `inventory_items_tenantId_status_idx` (`tenantId`,`status`);

--
-- Chỉ mục cho bảng `leave_requests`
--
ALTER TABLE `leave_requests`
  ADD PRIMARY KEY (`id`),
  ADD KEY `leave_requests_tenantId_status_idx` (`tenantId`,`status`),
  ADD KEY `leave_requests_userId_idx` (`userId`);

--
-- Chỉ mục cho bảng `menu_categories`
--
ALTER TABLE `menu_categories`
  ADD PRIMARY KEY (`id`),
  ADD KEY `menu_categories_tenantId_idx` (`tenantId`);

--
-- Chỉ mục cho bảng `menu_items`
--
ALTER TABLE `menu_items`
  ADD PRIMARY KEY (`id`),
  ADD KEY `menu_items_tenantId_isAvailable_isHidden_idx` (`tenantId`,`isAvailable`,`isHidden`),
  ADD KEY `menu_items_tenantId_categoryId_idx` (`tenantId`,`categoryId`),
  ADD KEY `menu_items_categoryId_fkey` (`categoryId`),
  ADD KEY `menu_items_inventoryItemId_fkey` (`inventoryItemId`);

--
-- Chỉ mục cho bảng `notifications`
--
ALTER TABLE `notifications`
  ADD PRIMARY KEY (`id`),
  ADD KEY `notifications_tenantId_type_idx` (`tenantId`,`type`);

--
-- Chỉ mục cho bảng `one_time_codes`
--
ALTER TABLE `one_time_codes`
  ADD PRIMARY KEY (`id`),
  ADD UNIQUE KEY `one_time_codes_code_key` (`code`),
  ADD KEY `one_time_codes_tenantId_code_idx` (`tenantId`,`code`),
  ADD KEY `one_time_codes_createdById_fkey` (`createdById`);

--
-- Chỉ mục cho bảng `operational_costs`
--
ALTER TABLE `operational_costs`
  ADD PRIMARY KEY (`id`),
  ADD KEY `operational_costs_tenantId_period_idx` (`tenantId`,`period`);

--
-- Chỉ mục cho bảng `orders`
--
ALTER TABLE `orders`
  ADD PRIMARY KEY (`id`),
  ADD KEY `orders_tenantId_status_idx` (`tenantId`,`status`),
  ADD KEY `orders_tenantId_tableId_status_idx` (`tenantId`,`tableId`,`status`),
  ADD KEY `orders_tenantId_createdAt_idx` (`tenantId`,`createdAt`),
  ADD KEY `orders_sessionToken_idx` (`sessionToken`),
  ADD KEY `orders_tableId_fkey` (`tableId`),
  ADD KEY `orders_customerId_fkey` (`customerId`),
  ADD KEY `orders_createdById_fkey` (`createdById`),
  ADD KEY `orders_confirmedById_fkey` (`confirmedById`);

--
-- Chỉ mục cho bảng `order_items`
--
ALTER TABLE `order_items`
  ADD PRIMARY KEY (`id`),
  ADD KEY `order_items_orderId_idx` (`orderId`),
  ADD KEY `order_items_menuItemId_idx` (`menuItemId`);

--
-- Chỉ mục cho bảng `payment_history`
--
ALTER TABLE `payment_history`
  ADD PRIMARY KEY (`id`),
  ADD KEY `payment_history_tenantId_idx` (`tenantId`);

--
-- Chỉ mục cho bảng `payrolls`
--
ALTER TABLE `payrolls`
  ADD PRIMARY KEY (`id`),
  ADD UNIQUE KEY `payrolls_userId_period_key` (`userId`,`period`),
  ADD KEY `payrolls_tenantId_period_idx` (`tenantId`,`period`),
  ADD KEY `payrolls_confirmedById_fkey` (`confirmedById`);

--
-- Chỉ mục cho bảng `payroll_items`
--
ALTER TABLE `payroll_items`
  ADD PRIMARY KEY (`id`),
  ADD KEY `payroll_items_payrollId_idx` (`payrollId`),
  ADD KEY `payroll_items_userId_fkey` (`userId`);

--
-- Chỉ mục cho bảng `refresh_tokens`
--
ALTER TABLE `refresh_tokens`
  ADD PRIMARY KEY (`id`),
  ADD UNIQUE KEY `refresh_tokens_token_key` (`token`),
  ADD KEY `refresh_tokens_userId_idx` (`userId`),
  ADD KEY `refresh_tokens_token_idx` (`token`);

--
-- Chỉ mục cho bảng `shifts`
--
ALTER TABLE `shifts`
  ADD PRIMARY KEY (`id`),
  ADD UNIQUE KEY `shifts_tenantId_name_key` (`tenantId`,`name`),
  ADD KEY `shifts_tenantId_idx` (`tenantId`);

--
-- Chỉ mục cho bảng `suppliers`
--
ALTER TABLE `suppliers`
  ADD PRIMARY KEY (`id`),
  ADD KEY `suppliers_tenantId_idx` (`tenantId`);

--
-- Chỉ mục cho bảng `tables`
--
ALTER TABLE `tables`
  ADD PRIMARY KEY (`id`),
  ADD UNIQUE KEY `tables_qrToken_key` (`qrToken`),
  ADD KEY `tables_tenantId_status_idx` (`tenantId`,`status`),
  ADD KEY `tables_qrToken_idx` (`qrToken`);

--
-- Chỉ mục cho bảng `table_groups`
--
ALTER TABLE `table_groups`
  ADD PRIMARY KEY (`id`),
  ADD KEY `table_groups_tenantId_idx` (`tenantId`);

--
-- Chỉ mục cho bảng `table_group_members`
--
ALTER TABLE `table_group_members`
  ADD PRIMARY KEY (`tableGroupId`,`tableId`),
  ADD KEY `table_group_members_tableId_fkey` (`tableId`);

--
-- Chỉ mục cho bảng `tenants`
--
ALTER TABLE `tenants`
  ADD PRIMARY KEY (`id`),
  ADD UNIQUE KEY `tenants_slug_key` (`slug`),
  ADD KEY `tenants_status_serviceEndAt_idx` (`status`,`serviceEndAt`);

--
-- Chỉ mục cho bảng `users`
--
ALTER TABLE `users`
  ADD PRIMARY KEY (`id`),
  ADD UNIQUE KEY `users_tenantId_email_key` (`tenantId`,`email`),
  ADD UNIQUE KEY `users_tenantId_phone_key` (`tenantId`,`phone`),
  ADD KEY `users_tenantId_role_idx` (`tenantId`,`role`),
  ADD KEY `users_tenantId_isActive_idx` (`tenantId`,`isActive`),
  ADD KEY `users_defaultShiftId_fkey` (`defaultShiftId`);

--
-- Chỉ mục cho bảng `user_notifications`
--
ALTER TABLE `user_notifications`
  ADD PRIMARY KEY (`id`),
  ADD UNIQUE KEY `user_notifications_notificationId_userId_key` (`notificationId`,`userId`),
  ADD KEY `user_notifications_userId_isRead_idx` (`userId`,`isRead`);

--
-- Các ràng buộc cho các bảng đã đổ
--

--
-- Các ràng buộc cho bảng `allowance_policies`
--
ALTER TABLE `allowance_policies`
  ADD CONSTRAINT `allowance_policies_tenantId_fkey` FOREIGN KEY (`tenantId`) REFERENCES `tenants` (`id`) ON UPDATE CASCADE;

--
-- Các ràng buộc cho bảng `attendance`
--
ALTER TABLE `attendance`
  ADD CONSTRAINT `attendance_shiftId_fkey` FOREIGN KEY (`shiftId`) REFERENCES `shifts` (`id`) ON DELETE SET NULL ON UPDATE CASCADE,
  ADD CONSTRAINT `attendance_tenantId_fkey` FOREIGN KEY (`tenantId`) REFERENCES `tenants` (`id`) ON UPDATE CASCADE,
  ADD CONSTRAINT `attendance_userId_fkey` FOREIGN KEY (`userId`) REFERENCES `users` (`id`) ON UPDATE CASCADE;

--
-- Các ràng buộc cho bảng `audit_logs`
--
ALTER TABLE `audit_logs`
  ADD CONSTRAINT `audit_logs_tenantId_fkey` FOREIGN KEY (`tenantId`) REFERENCES `tenants` (`id`) ON DELETE SET NULL ON UPDATE CASCADE,
  ADD CONSTRAINT `audit_logs_userId_fkey` FOREIGN KEY (`userId`) REFERENCES `users` (`id`) ON DELETE SET NULL ON UPDATE CASCADE;

--
-- Các ràng buộc cho bảng `chat_groups`
--
ALTER TABLE `chat_groups`
  ADD CONSTRAINT `chat_groups_tenantId_fkey` FOREIGN KEY (`tenantId`) REFERENCES `tenants` (`id`) ON UPDATE CASCADE;

--
-- Các ràng buộc cho bảng `chat_members`
--
ALTER TABLE `chat_members`
  ADD CONSTRAINT `chat_members_groupId_fkey` FOREIGN KEY (`groupId`) REFERENCES `chat_groups` (`id`) ON DELETE CASCADE ON UPDATE CASCADE,
  ADD CONSTRAINT `chat_members_userId_fkey` FOREIGN KEY (`userId`) REFERENCES `users` (`id`) ON DELETE CASCADE ON UPDATE CASCADE;

--
-- Các ràng buộc cho bảng `chat_messages`
--
ALTER TABLE `chat_messages`
  ADD CONSTRAINT `chat_messages_groupId_fkey` FOREIGN KEY (`groupId`) REFERENCES `chat_groups` (`id`) ON DELETE CASCADE ON UPDATE CASCADE,
  ADD CONSTRAINT `chat_messages_senderId_fkey` FOREIGN KEY (`senderId`) REFERENCES `users` (`id`) ON UPDATE CASCADE,
  ADD CONSTRAINT `chat_messages_tenantId_fkey` FOREIGN KEY (`tenantId`) REFERENCES `tenants` (`id`) ON UPDATE CASCADE;

--
-- Các ràng buộc cho bảng `customers`
--
ALTER TABLE `customers`
  ADD CONSTRAINT `customers_tenantId_fkey` FOREIGN KEY (`tenantId`) REFERENCES `tenants` (`id`) ON UPDATE CASCADE;

--
-- Các ràng buộc cho bảng `deduction_policies`
--
ALTER TABLE `deduction_policies`
  ADD CONSTRAINT `deduction_policies_tenantId_fkey` FOREIGN KEY (`tenantId`) REFERENCES `tenants` (`id`) ON UPDATE CASCADE;

--
-- Các ràng buộc cho bảng `device_sessions`
--
ALTER TABLE `device_sessions`
  ADD CONSTRAINT `device_sessions_tenantId_fkey` FOREIGN KEY (`tenantId`) REFERENCES `tenants` (`id`) ON DELETE SET NULL ON UPDATE CASCADE,
  ADD CONSTRAINT `device_sessions_userId_fkey` FOREIGN KEY (`userId`) REFERENCES `users` (`id`) ON DELETE CASCADE ON UPDATE CASCADE;

--
-- Các ràng buộc cho bảng `inventory_imports`
--
ALTER TABLE `inventory_imports`
  ADD CONSTRAINT `inventory_imports_supplierId_fkey` FOREIGN KEY (`supplierId`) REFERENCES `suppliers` (`id`) ON DELETE SET NULL ON UPDATE CASCADE,
  ADD CONSTRAINT `inventory_imports_tenantId_fkey` FOREIGN KEY (`tenantId`) REFERENCES `tenants` (`id`) ON UPDATE CASCADE;

--
-- Các ràng buộc cho bảng `inventory_import_lines`
--
ALTER TABLE `inventory_import_lines`
  ADD CONSTRAINT `inventory_import_lines_importId_fkey` FOREIGN KEY (`importId`) REFERENCES `inventory_imports` (`id`) ON DELETE CASCADE ON UPDATE CASCADE,
  ADD CONSTRAINT `inventory_import_lines_inventoryItemId_fkey` FOREIGN KEY (`inventoryItemId`) REFERENCES `inventory_items` (`id`) ON UPDATE CASCADE;

--
-- Các ràng buộc cho bảng `inventory_items`
--
ALTER TABLE `inventory_items`
  ADD CONSTRAINT `inventory_items_tenantId_fkey` FOREIGN KEY (`tenantId`) REFERENCES `tenants` (`id`) ON UPDATE CASCADE;

--
-- Các ràng buộc cho bảng `leave_requests`
--
ALTER TABLE `leave_requests`
  ADD CONSTRAINT `leave_requests_userId_fkey` FOREIGN KEY (`userId`) REFERENCES `users` (`id`) ON UPDATE CASCADE;

--
-- Các ràng buộc cho bảng `menu_categories`
--
ALTER TABLE `menu_categories`
  ADD CONSTRAINT `menu_categories_tenantId_fkey` FOREIGN KEY (`tenantId`) REFERENCES `tenants` (`id`) ON UPDATE CASCADE;

--
-- Các ràng buộc cho bảng `menu_items`
--
ALTER TABLE `menu_items`
  ADD CONSTRAINT `menu_items_categoryId_fkey` FOREIGN KEY (`categoryId`) REFERENCES `menu_categories` (`id`) ON UPDATE CASCADE,
  ADD CONSTRAINT `menu_items_inventoryItemId_fkey` FOREIGN KEY (`inventoryItemId`) REFERENCES `inventory_items` (`id`) ON DELETE SET NULL ON UPDATE CASCADE,
  ADD CONSTRAINT `menu_items_tenantId_fkey` FOREIGN KEY (`tenantId`) REFERENCES `tenants` (`id`) ON UPDATE CASCADE;

--
-- Các ràng buộc cho bảng `notifications`
--
ALTER TABLE `notifications`
  ADD CONSTRAINT `notifications_tenantId_fkey` FOREIGN KEY (`tenantId`) REFERENCES `tenants` (`id`) ON DELETE SET NULL ON UPDATE CASCADE;

--
-- Các ràng buộc cho bảng `one_time_codes`
--
ALTER TABLE `one_time_codes`
  ADD CONSTRAINT `one_time_codes_createdById_fkey` FOREIGN KEY (`createdById`) REFERENCES `users` (`id`) ON UPDATE CASCADE;

--
-- Các ràng buộc cho bảng `operational_costs`
--
ALTER TABLE `operational_costs`
  ADD CONSTRAINT `operational_costs_tenantId_fkey` FOREIGN KEY (`tenantId`) REFERENCES `tenants` (`id`) ON UPDATE CASCADE;

--
-- Các ràng buộc cho bảng `orders`
--
ALTER TABLE `orders`
  ADD CONSTRAINT `orders_confirmedById_fkey` FOREIGN KEY (`confirmedById`) REFERENCES `users` (`id`) ON DELETE SET NULL ON UPDATE CASCADE,
  ADD CONSTRAINT `orders_createdById_fkey` FOREIGN KEY (`createdById`) REFERENCES `users` (`id`) ON DELETE SET NULL ON UPDATE CASCADE,
  ADD CONSTRAINT `orders_customerId_fkey` FOREIGN KEY (`customerId`) REFERENCES `customers` (`id`) ON DELETE SET NULL ON UPDATE CASCADE,
  ADD CONSTRAINT `orders_tableId_fkey` FOREIGN KEY (`tableId`) REFERENCES `tables` (`id`) ON UPDATE CASCADE,
  ADD CONSTRAINT `orders_tenantId_fkey` FOREIGN KEY (`tenantId`) REFERENCES `tenants` (`id`) ON UPDATE CASCADE;

--
-- Các ràng buộc cho bảng `order_items`
--
ALTER TABLE `order_items`
  ADD CONSTRAINT `order_items_menuItemId_fkey` FOREIGN KEY (`menuItemId`) REFERENCES `menu_items` (`id`) ON UPDATE CASCADE,
  ADD CONSTRAINT `order_items_orderId_fkey` FOREIGN KEY (`orderId`) REFERENCES `orders` (`id`) ON DELETE CASCADE ON UPDATE CASCADE;

--
-- Các ràng buộc cho bảng `payment_history`
--
ALTER TABLE `payment_history`
  ADD CONSTRAINT `payment_history_tenantId_fkey` FOREIGN KEY (`tenantId`) REFERENCES `tenants` (`id`) ON UPDATE CASCADE;

--
-- Các ràng buộc cho bảng `payrolls`
--
ALTER TABLE `payrolls`
  ADD CONSTRAINT `payrolls_confirmedById_fkey` FOREIGN KEY (`confirmedById`) REFERENCES `users` (`id`) ON DELETE SET NULL ON UPDATE CASCADE,
  ADD CONSTRAINT `payrolls_tenantId_fkey` FOREIGN KEY (`tenantId`) REFERENCES `tenants` (`id`) ON UPDATE CASCADE,
  ADD CONSTRAINT `payrolls_userId_fkey` FOREIGN KEY (`userId`) REFERENCES `users` (`id`) ON UPDATE CASCADE;

--
-- Các ràng buộc cho bảng `payroll_items`
--
ALTER TABLE `payroll_items`
  ADD CONSTRAINT `payroll_items_payrollId_fkey` FOREIGN KEY (`payrollId`) REFERENCES `payrolls` (`id`) ON DELETE CASCADE ON UPDATE CASCADE,
  ADD CONSTRAINT `payroll_items_userId_fkey` FOREIGN KEY (`userId`) REFERENCES `users` (`id`) ON UPDATE CASCADE;

--
-- Các ràng buộc cho bảng `refresh_tokens`
--
ALTER TABLE `refresh_tokens`
  ADD CONSTRAINT `refresh_tokens_userId_fkey` FOREIGN KEY (`userId`) REFERENCES `users` (`id`) ON DELETE CASCADE ON UPDATE CASCADE;

--
-- Các ràng buộc cho bảng `shifts`
--
ALTER TABLE `shifts`
  ADD CONSTRAINT `shifts_tenantId_fkey` FOREIGN KEY (`tenantId`) REFERENCES `tenants` (`id`) ON UPDATE CASCADE;

--
-- Các ràng buộc cho bảng `suppliers`
--
ALTER TABLE `suppliers`
  ADD CONSTRAINT `suppliers_tenantId_fkey` FOREIGN KEY (`tenantId`) REFERENCES `tenants` (`id`) ON UPDATE CASCADE;

--
-- Các ràng buộc cho bảng `tables`
--
ALTER TABLE `tables`
  ADD CONSTRAINT `tables_tenantId_fkey` FOREIGN KEY (`tenantId`) REFERENCES `tenants` (`id`) ON UPDATE CASCADE;

--
-- Các ràng buộc cho bảng `table_group_members`
--
ALTER TABLE `table_group_members`
  ADD CONSTRAINT `table_group_members_tableGroupId_fkey` FOREIGN KEY (`tableGroupId`) REFERENCES `table_groups` (`id`) ON DELETE CASCADE ON UPDATE CASCADE,
  ADD CONSTRAINT `table_group_members_tableId_fkey` FOREIGN KEY (`tableId`) REFERENCES `tables` (`id`) ON DELETE CASCADE ON UPDATE CASCADE;

--
-- Các ràng buộc cho bảng `users`
--
ALTER TABLE `users`
  ADD CONSTRAINT `users_defaultShiftId_fkey` FOREIGN KEY (`defaultShiftId`) REFERENCES `shifts` (`id`) ON DELETE SET NULL ON UPDATE CASCADE,
  ADD CONSTRAINT `users_tenantId_fkey` FOREIGN KEY (`tenantId`) REFERENCES `tenants` (`id`) ON DELETE SET NULL ON UPDATE CASCADE;

--
-- Các ràng buộc cho bảng `user_notifications`
--
ALTER TABLE `user_notifications`
  ADD CONSTRAINT `user_notifications_notificationId_fkey` FOREIGN KEY (`notificationId`) REFERENCES `notifications` (`id`) ON DELETE CASCADE ON UPDATE CASCADE,
  ADD CONSTRAINT `user_notifications_userId_fkey` FOREIGN KEY (`userId`) REFERENCES `users` (`id`) ON DELETE CASCADE ON UPDATE CASCADE;
COMMIT;

/*!40101 SET CHARACTER_SET_CLIENT=@OLD_CHARACTER_SET_CLIENT */;
/*!40101 SET CHARACTER_SET_RESULTS=@OLD_CHARACTER_SET_RESULTS */;
/*!40101 SET COLLATION_CONNECTION=@OLD_COLLATION_CONNECTION */;
