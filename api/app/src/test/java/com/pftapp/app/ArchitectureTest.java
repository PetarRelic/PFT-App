package com.pftapp.app;

import com.tngtech.archunit.core.importer.ImportOption;
import com.tngtech.archunit.junit.AnalyzeClasses;
import com.tngtech.archunit.junit.ArchTest;
import com.tngtech.archunit.lang.ArchRule;

import static com.tngtech.archunit.lang.syntax.ArchRuleDefinition.classes;
import static com.tngtech.archunit.lang.syntax.ArchRuleDefinition.noClasses;

@AnalyzeClasses(packages = "com.pftapp", importOptions = ImportOption.DoNotIncludeTests.class)
class ArchitectureTest {

    @ArchTest
    static final ArchRule SKL_03_domain_core_is_framework_free = classes()
            .that().resideInAPackage("com.pftapp.domain..")
            .should().onlyDependOnClassesThat().resideInAnyPackage("java..", "com.pftapp.domain..")
            .allowEmptyShould(true)
            .as("SKL-03: domain core depends only on Java and the domain");

    @ArchTest
    static final ArchRule SKL_04_application_depends_only_on_domain = classes()
            .that().resideInAPackage("com.pftapp.application..")
            .should().onlyDependOnClassesThat()
            .resideInAnyPackage("java..", "com.pftapp.domain..", "com.pftapp.application..")
            .as("SKL-04: application depends only on Java, the domain and itself");

    @ArchTest
    static final ArchRule AIL_only_the_anthropic_adapter_knows_the_ai_library = noClasses()
            .that().resideOutsideOfPackage("com.pftapp.adapters.anthropic..")
            .should().dependOnClassesThat().resideInAPackage("com.anthropic..")
            .as("AIL: only the Anthropic adapter depends on the AI library");

    @ArchTest
    static final ArchRule SKL_04_adapters_do_not_depend_on_wiring = noClasses()
            .that().resideInAPackage("com.pftapp.adapters..")
            .should().dependOnClassesThat().resideInAPackage("com.pftapp.app..")
            .as("SKL-04: adapters never depend on the Spring Boot wiring");
}
