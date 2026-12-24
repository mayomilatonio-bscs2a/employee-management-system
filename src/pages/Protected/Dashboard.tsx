
import {
    Badge,
    Box,
    Button,
    Flex,
    Heading,
    HStack,
    SimpleGrid,
    Stack,
    Text,
} from '@chakra-ui/react'
import { Link as RouterLink } from 'react-router-dom'
import {
    LuUsers,
    LuShieldCheck,
    LuUserCog,
    LuArrowRight,
    LuBuilding2,
} from 'react-icons/lu'
import { useAuth } from '@/context/AuthContext'
import { useEmployees } from '@/hooks/useEmployees'

function StatCard({
    title,
    value,
    description,
    icon,
}: {
    title: string
    value: string | number
    description: string
    icon: React.ReactNode
}) {
    return (
        <Box
            p={5}
            bg="bg.panel"
            borderWidth="1px"
            borderColor="border"
            borderRadius="lg"
            shadow="sm"
        >
            <HStack justify="space-between" mb={4}>
                <Text color="fg.muted" fontSize="sm" fontWeight="medium">
                    {title}
                </Text>
                <Box color="blue.500" fontSize="xl">
                    {icon}
                </Box>
            </HStack>

            <Heading size="2xl" mb={1}>
                {value}
            </Heading>

            <Text color="fg.muted" fontSize="xs">
                {description}
            </Text>
        </Box>
    )
}

export default function Dashboard() {
    const { session, isAdmin } = useAuth()
    const { employees, loading } = useEmployees(isAdmin)

    const userEmail = session?.user?.email ?? 'User'
    const firstName = userEmail.split('@')[0]

    return (
        <Stack w="100%" gap={6}>
            {/* Welcome Section */}
            <Flex
                justify="space-between"
                align={{ base: 'flex-start', md: 'center' }}
                direction={{ base: 'column', md: 'row' }}
                gap={3}
            >
                <Box>
                    <Heading
                        fontSize={{ base: 'xl', md: '2xl' }}
                        mb={2}
                    >
                        Welcome back, {firstName}!
                    </Heading>

                    <Text color="fg.muted" fontSize="sm">
                        Here's an overview of your employee management system.
                    </Text>
                </Box>

                <Badge
                    colorPalette={isAdmin ? 'green' : 'blue'}
                    px={3}
                    py={2}
                    borderRadius="md"
                >
                    <HStack gap={1}>
                        <LuShieldCheck />
                        {isAdmin ? 'Administrator' : 'Non-Administrator'}
                    </HStack>
                </Badge>
            </Flex>

            {/* Statistics */}
            <SimpleGrid columns={{ base: 1, sm: 2 }} gap={4}>
                <StatCard
                    title="Total Employees"
                    value={loading ? '...' : employees.length}
                    description="Employee records available to you"
                    icon={<LuUsers />}
                />

                <StatCard
                    title="Your Account"
                    value={isAdmin ? 'Admin' : 'Standard'}
                    description="Your current access level"
                    icon={<LuShieldCheck />}
                />
            </SimpleGrid>

            {/* Quick Actions */}
            <Box>
                <Heading size="md" mb={4}>
                    Quick Access
                </Heading>

                <SimpleGrid columns={{ base: 1, md: 2 }} gap={4}>
                    <Box
                        p={5}
                        borderWidth="1px"
                        borderColor="border"
                        borderRadius="lg"
                        bg="bg.panel"
                    >
                        <HStack mb={3}>
                            <LuUsers size={22} />
                            <Heading size="sm">Employees</Heading>
                        </HStack>

                        <Text color="fg.muted" fontSize="sm" mb={4}>
                            View and manage employee records.
                        </Text>

                        <Button
                            asChild
                            size="sm"
                            colorPalette="blue"
                        >
                            <RouterLink to="/employees">
                                View Employees <LuArrowRight />
                            </RouterLink>
                        </Button>
                    </Box>

                    {isAdmin && (
                        <Box
                            p={5}
                            borderWidth="1px"
                            borderColor="border"
                            borderRadius="lg"
                            bg="bg.panel"
                        >
                            <HStack mb={3}>
                                <LuUserCog size={22} />
                                <Heading size="sm">User Management</Heading>
                            </HStack>

                            <Text color="fg.muted" fontSize="sm" mb={4}>
                                View and manage system users and their roles.
                            </Text>

                            <Button
                                asChild
                                size="sm"
                                colorPalette="blue"
                            >
                                <RouterLink to="/users">
                                    View Users <LuArrowRight />
                                </RouterLink>
                            </Button>
                        </Box>
                    )}
                </SimpleGrid>
            </Box>

            {/* Employee Overview */}
            <Box
                borderWidth="1px"
                borderColor="border"
                borderRadius="lg"
                bg="bg.panel"
                p={5}
            >
                <Flex
                    justify="space-between"
                    align="center"
                    mb={4}
                    gap={2}
                >
                    <HStack>
                        <LuBuilding2 />
                        <Heading size="md">
                            Employee Overview
                        </Heading>
                    </HStack>

                    <Button
                        asChild
                        variant="ghost"
                        size="sm"
                    >
                        <RouterLink to="/employees">
                            View All <LuArrowRight />
                        </RouterLink>
                    </Button>
                </Flex>

                {loading ? (
                    <Text color="fg.muted" fontSize="sm">
                        Loading employee records...
                    </Text>
                ) : employees.length === 0 ? (
                    <Box py={8} textAlign="center">
                        <LuUsers size={32} />
                        <Text mt={3} fontWeight="medium">
                            No employees found
                        </Text>
                        <Text color="fg.muted" fontSize="sm">
                            Employee records will appear here once available.
                        </Text>
                    </Box>
                ) : (
                    <Stack gap={3}>
                        {employees.slice(0, 5).map((employee) => (
                            <Flex
                                key={employee.id}
                                justify="space-between"
                                align="center"
                                borderBottomWidth="1px"
                                borderColor="border"
                                pb={3}
                                gap={3}
                            >
                                <Box>
                                    <Text fontWeight="medium">
                                        {employee.f_name} {employee.m_name}{' '}
                                        {employee.l_name} {employee.ext_name}
                                    </Text>
                                    <Text fontSize="xs" color="fg.muted">
                                        {employee.email}
                                    </Text>
                                </Box>

                                <Badge colorPalette="green">
                                    Employee
                                </Badge>
                            </Flex>
                        ))}
                    </Stack>
                )}
            </Box>

            {/* Footer */}
            <Text
                textAlign="center"
                color="fg.muted"
                fontSize="xs"
                py={2}
            >
                Employee Management System • Dashboard
            </Text>
        </Stack>
    )
}
