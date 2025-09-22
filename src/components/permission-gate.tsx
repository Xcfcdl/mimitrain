"use client"

import React from 'react'
import { User, checkUserPermission, checkUserRole } from '@/lib/auth-middleware'

interface PermissionGateProps {
  children: React.ReactNode
  permission?: string
  role?: string
  fallback?: React.ReactNode
  user?: User | null
}

export function PermissionGate({
  children,
  permission,
  role,
  fallback = null,
  user = null
}: PermissionGateProps) {
  if (permission && !checkUserPermission(user, permission)) {
    return <>{fallback}</>
  }
  
  if (role && !checkUserRole(user, role)) {
    return <>{fallback}</>
  }
  
  return <>{children}</>
}

// 超级管理员权限组件
export function SuperAdminOnly({
  children,
  fallback = null,
  user = null
}: {
  children: React.ReactNode
  fallback?: React.ReactNode
  user?: User | null
}) {
  return (
    <PermissionGate role="super_admin" fallback={fallback} user={user}>
      {children}
    </PermissionGate>
  )
}

// 管理员权限组件
export function AdminOnly({
  children,
  fallback = null,
  user = null
}: {
  children: React.ReactNode
  fallback?: React.ReactNode
  user?: User | null
}) {
  return (
    <PermissionGate role="admin" fallback={fallback} user={user}>
      {children}
    </PermissionGate>
  )
}