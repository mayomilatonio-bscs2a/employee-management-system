
import { useEffect, useState } from 'react'

import {
    EMPLOYEE_TABLE,
    type Employee,
    type EmployeeFormValues,
} from '@/types/employee'

import { notifyTransaction } from '@/utils/notify'
import { supabaseRest } from '@/utils/supabaseRest'
import { authHeaders } from '@/utils/auth'
import { decryptPhone, encryptPhone } from '@/utils/phoneCrypto'

type EmployeeRpcRow = Omit<Employee, 'email' | 'phone'> & {
    email: string | null
    phone: string | null
}

const sortByFirstName = (list: Employee[]) =>
    [...list].sort((a, b) => a.f_name.localeCompare(b.f_name))

export function useEmployees(isAdmin: boolean) {
    const [employees, setEmployees] = useState<Employee[]>([])
    const [loading, setLoading] = useState(true)

    // Retrieve employee records through the secure database function
    useEffect(() => {
        let active = true

        const loadEmployees = async () => {
            setLoading(true)

            try {
                const { ok, data } = await supabaseRest<EmployeeRpcRow[]>(
                    'rpc/ems_list_employees',
                    {
                        method: 'POST',
                        headers: authHeaders(),
                        body: JSON.stringify({}),
                    }
                )

                if (!active) return

                if (ok && Array.isArray(data)) {
                    const rows: Employee[] = await Promise.all(
                        data.map(async (row) => {
                            let phone = row.phone ?? ''

                            if (isAdmin && phone) {
                                phone = await decryptPhone(phone).catch(
                                    () => 'Unable to decrypt'
                                )
                            }

                            return {
                                ...row,
                                email: row.email ?? '',
                                phone,
                            }
                        })
                    )

                    if (active) {
                        setEmployees(sortByFirstName(rows))
                    }
                } else {
                    setEmployees([])
                }
            } catch {
                if (active) setEmployees([])
            } finally {
                if (active) setLoading(false)
            }
        }

        void loadEmployees()

        return () => {
            active = false
        }
    }, [isAdmin])

    // Add Employee
    const addEmployee = async (values: EmployeeFormValues) => {
        const encryptedValues = {
            ...values,
            phone: await encryptPhone(values.phone),
        }

        const { ok, data } = await supabaseRest<Employee[]>(
            EMPLOYEE_TABLE,
            {
                method: 'POST',
                headers: {
                    ...authHeaders(),
                    Prefer: 'return=minimal',
                },
                body: JSON.stringify(encryptedValues),
            }
        )

        const next: Employee = {
            ...(data?.[0] ?? {
                id: crypto.randomUUID(),
                ...values,
            }),
            ...values,
        }

        if (ok) {
            setEmployees((prev) =>
                sortByFirstName([...prev, next])
            )
        }

        notifyTransaction(
            ok,
            'Employee added',
            'Failed to add employee'
        )
    }

    // Update Employee
    const updateEmployee = async (
        id: string,
        values: EmployeeFormValues
    ) => {
        const encryptedValues = {
            ...values,
            phone: await encryptPhone(values.phone),
        }

        const { ok } = await supabaseRest<Employee[]>(
            `${EMPLOYEE_TABLE}?id=eq.${encodeURIComponent(id)}`,
            {
                method: 'PATCH',
                headers: {
                    ...authHeaders(),
                    Prefer: 'return=minimal',
                },
                body: JSON.stringify(encryptedValues),
            }
        )

        if (ok) {
            setEmployees((prev) =>
                sortByFirstName(
                    prev.map((emp) =>
                        emp.id === id
                            ? { ...emp, ...values }
                            : emp
                    )
                )
            )
        }

        notifyTransaction(
            ok,
            'Employee updated',
            'Failed to update employee'
        )
    }

    // Delete Employee
    const deleteEmployee = async (id: string) => {
        const { ok } = await supabaseRest<null>(
            `${EMPLOYEE_TABLE}?id=eq.${encodeURIComponent(id)}`,
            {
                method: 'DELETE',
                headers: authHeaders(),
            }
        )

        if (ok) {
            setEmployees((prev) =>
                prev.filter((emp) => emp.id !== id)
            )
        }

        notifyTransaction(
            ok,
            'Employee deleted',
            'Failed to delete employee'
        )
    }

    return {
        employees,
        loading,
        addEmployee,
        updateEmployee,
        deleteEmployee,
    }
}
