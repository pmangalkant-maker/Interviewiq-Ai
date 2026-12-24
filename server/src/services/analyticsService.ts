import { repository } from '../db/repository.ts';

export const analyticsService = {
  async getCandidateOverview(userId: string) {
    const [interviews, reports] = await Promise.all([
      repository.listInterviewsByUser(userId),
      repository.listReportsByUser(userId),
    ]);

    const completed = interviews.filter(
      (i) => i.status === 'report_generated' || i.status === 'completed'
    );
    const inProgress = interviews.filter(
      (i) => i.status === 'in_progress' || i.status === 'paused'
    );

    const avg = (nums: number[]) =>
      nums.length === 0 ? 0 : Math.round((nums.reduce((a, b) => a + b, 0) / nums.length) * 10) / 10;

    const avgOverall = avg(reports.map((r) => r.overallScore));
    const avgTechnical = avg(reports.map((r) => r.technicalScore));
    const avgProblemSolving = avg(reports.map((r) => r.problemSolvingScore));
    const avgCommunication = avg(reports.map((r) => r.communicationScore));

    const recentProgress =
      reports.length >= 2
        ? Math.round((reports[0].overallScore - reports[1].overallScore) * 10) / 10
        : null;

    const totalMinutesPracticed = Math.round(
      interviews.reduce((sum, i) => sum + Math.max(0, i.elapsedSeconds), 0) / 60
    );

    return {
      totalInterviews: interviews.length,
      completedInterviews: completed.length,
      inProgressCount: inProgress.length,
      averageScore: avgOverall,
      averageTechnical: avgTechnical,
      averageProblemSolving: avgProblemSolving,
      averageCommunication: avgCommunication,
      recentDelta: recentProgress,
      totalMinutesPracticed,
      recentInterviews: interviews.slice(0, 6),
    };
  },

  async getCandidateProgress(userId: string) {
    const [interviews, reports] = await Promise.all([
      repository.listInterviewsByUser(userId),
      repository.listReportsByUser(userId),
    ]);
    const interviewMap = new Map(interviews.map((i) => [i.id, i]));

    const timeline = [...reports]
      .sort((a, b) => a.generatedAt.localeCompare(b.generatedAt))
      .map((r, idx) => {
        const session = interviewMap.get(r.interviewId);
        return {
          index: idx + 1,
          interviewId: r.interviewId,
          date: r.generatedAt.slice(0, 10),
          label: session ? `${session.targetRole.split(' ')[0]} #${idx + 1}` : `Session #${idx + 1}`,
          role: session?.targetRole || 'Interview',
          type: session?.interviewType || 'Technical',
          difficulty: session?.difficulty || 'Intermediate',
          overallScore: r.overallScore,
          technicalScore: r.technicalScore,
          problemSolvingScore: r.problemSolvingScore,
          communicationScore: r.communicationScore,
        };
      });

    const byTypeMap = new Map<string, number[]>();
    for (const r of reports) {
      const t = interviewMap.get(r.interviewId)?.interviewType || 'Technical';
      const arr = byTypeMap.get(t) || [];
      arr.push(r.overallScore);
      byTypeMap.set(t, arr);
    }

    const byType = Array.from(byTypeMap.entries()).map(([type, scores]) => ({
      type,
      sessions: scores.length,
      averageScore: Math.round((scores.reduce((a, b) => a + b, 0) / scores.length) * 10) / 10,
    }));

    return { timeline, byType };
  },

  async getCandidateSkills(userId: string) {
    const reports = await repository.listReportsByUser(userId);
    const topicMap = new Map<string, { sum: number; count: number }>();
    const gapCounts = new Map<string, number>();

    for (const r of reports) {
      for (const topic of r.topicScores) {
        const existing = topicMap.get(topic.topic) || { sum: 0, count: 0 };
        existing.sum += topic.score * topic.questionCount;
        existing.count += topic.questionCount;
        topicMap.set(topic.topic, existing);
      }
      for (const gap of r.topicGaps) {
        const k = gap.trim();
        if (k) gapCounts.set(k, (gapCounts.get(k) || 0) + 1);
      }
    }

    const topics = Array.from(topicMap.entries())
      .map(([topic, { sum, count }]) => ({
        topic,
        averageScore: Math.round((sum / Math.max(1, count)) * 10) / 10,
        questionsAnswered: count,
      }))
      .sort((a, b) => b.averageScore - a.averageScore);

    const strongestAreas = topics.slice(0, 5);
    const weakestAreas = [...topics].sort((a, b) => a.averageScore - b.averageScore).slice(0, 5);
    const frequentlyMissedConcepts = Array.from(gapCounts.entries())
      .sort((a, b) => b[1] - a[1])
      .slice(0, 10)
      .map(([concept, occurrences]) => ({ concept, occurrences }));

    return {
      topics,
      strongestAreas,
      weakestAreas,
      frequentlyMissedConcepts,
    };
  },

  async getPlatformAnalytics() {
    const [users, interviews, reports, questions, templates] = await Promise.all([
      repository.listUsers(),
      repository.listAllInterviews(),
      repository.listAllReports(),
      repository.listQuestionBank(),
      repository.listTemplates(),
    ]);

    const roleMap = new Map<string, number>();
    const typeMap = new Map<string, number>();
    const statusMap = new Map<string, number>();

    for (const i of interviews) {
      roleMap.set(i.targetRole, (roleMap.get(i.targetRole) || 0) + 1);
      typeMap.set(i.interviewType, (typeMap.get(i.interviewType) || 0) + 1);
      statusMap.set(i.status, (statusMap.get(i.status) || 0) + 1);
    }

    const avgPlatformScore =
      reports.length === 0
        ? 0
        : Math.round((reports.reduce((a, r) => a + r.overallScore, 0) / reports.length) * 10) / 10;

    return {
      totals: {
        users: users.length,
        interviews: interviews.length,
        completedReports: reports.length,
        questionBankItems: questions.length,
        templates: templates.length,
        averageScore: avgPlatformScore,
      },
      byRole: Array.from(roleMap.entries()).map(([role, count]) => ({ role, count })),
      byType: Array.from(typeMap.entries()).map(([type, count]) => ({ type, count })),
      byStatus: Array.from(statusMap.entries()).map(([status, count]) => ({ status, count })),
    };
  },
};
