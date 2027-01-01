package com.briefready;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.atLeastOnce;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import com.briefready.dto.WorkflowDtos.ScopeImpactRequest;
import com.briefready.dto.WorkflowDtos.WorkflowRequest;
import com.briefready.entity.Project;
import com.briefready.entity.User;
import com.briefready.service.ProjectService;
import com.briefready.service.ScopeImpactService;
import com.briefready.service.WorkflowService;
import com.fasterxml.jackson.databind.ObjectMapper;
import java.util.List;
import org.junit.jupiter.api.Test;

class WorkflowServiceTest {
    @Test
    void analyzesValidatesAndChecksImpactWithinTheOwnedProject() throws Exception {
        User owner = mock(User.class);
        Project project = mock(Project.class);
        ProjectService projects = mock(ProjectService.class);
        when(project.getDescription()).thenReturn(
            "A web app lets local customers order meals and track deliveries."
        );
        when(projects.require(owner, 42L)).thenReturn(project);
        DemoAi demoAi = new DemoAi();
        WorkflowService workflows = new WorkflowService(projects, demoAi, demoAi);

        var analysis = workflows.analyze(owner, 42L, new WorkflowRequest(
            List.of(),
            null,
            List.of(),
            List.of(),
            null,
            null
        ));

        assertTrue(analysis.requirements().stream().anyMatch(item -> item.text().equals("Order placement")));
        assertEquals("demo", analysis.mode());
        var validation = workflows.validate(owner, 42L, new WorkflowRequest(
            analysis.requirements(),
            analysis.question(),
            List.of(),
            List.of(),
            analysis.mode(),
            analysis.fallbackReason()
        ));
        assertTrue(validation.counts().requirementsChecked() > 0);

        ObjectMapper json = new ObjectMapper();
        ScopeImpactService impacts = new ScopeImpactService(workflows);
        var impact = impacts.analyze(owner, 42L, new ScopeImpactRequest(
            new WorkflowRequest(
                analysis.requirements(),
                analysis.question(),
                List.of(),
                List.of(),
                analysis.mode(),
                analysis.fallbackReason()
            ),
            json.readTree("""
                {"mode":"modify","targetId":"delivery","original":{"title":"Delivery status","detail":"Track delivery"},
                 "proposed":{"title":"Delivery status","detail":"Track delivery and send SMS notifications"}}
                """),
            json.readTree("""
                {"sections":[{"id":"functional","title":"Functional requirements","items":[
                  {"id":"delivery","title":"Delivery status","detail":"Track delivery"},
                  {"id":"notifications","title":"Notifications","detail":"Send delivery updates"}
                ]}]}
                """)
        ));

        assertEquals(1, impact.directlyAffected().size());
        assertEquals("notifications", impact.directlyAffected().get(0).targetId());
        verify(projects, atLeastOnce()).require(owner, 42L);
    }
}
