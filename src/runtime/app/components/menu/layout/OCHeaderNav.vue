<template>
    <section class="fixed z-10 mx-auto">
        <!-- navbar -->
        <nav class="flex justify-between bg-primary text-white w-screen">
            <div class="px-5 xl:px-12 py-6 flex w-full items-center">
                <a class="text-3xl font-bold font-heading" href="#">
                    <slot name="logo">Logo</slot>
                </a>
                <slot name="left">Left</slot>

                <!-- Center -->
                <div class="hidden md:flex px-4 mx-auto font-semibold font-heading space-x-12">
                    <slot name="center">Center</slot>
                </div>

                <slot name="right">Right</slot>
            </div>

            <!-- Responsive navbar -->
            <a class="navbar-burger self-center mr-12 xl:hidden" href="#">
                <svg xmlns="http://www.w3.org/2000/svg" class="h-6 w-6 hover:text-gray-200" fill="none" viewBox="0 0 24 24"
                    stroke="currentColor">
                    <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M4 6h16M4 12h16M4 18h16" />
                </svg>
            </a>
        </nav>

    </section>
</template>