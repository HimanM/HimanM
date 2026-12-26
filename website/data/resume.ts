import profileData from '@/data/profile.json';

export type ResumeEducation = {
  degree: string;
  school: string;
  honors: string;
  year: string;
};

export type ResumeProject = {
  title: string;
  stack: string;
  repository: string;
  /** Optional slug under /projects/[slug] for interactive case-study linking on the web resume. */
  caseStudySlug?: string;
  /** Supports **bold** inline markers for key technologies/metrics. */
  bullets: string[];
};

export type ResumeCertItem = {
  label: string;
  url: string;
  separator?: string;
};

export type ResumeCertificationLine = {
  items: ResumeCertItem[];
  issuer: string;
};

export type ResumeSkillCategory = {
  category: string;
  items: string[];
};

export type ResumeData = {
  name: string;
  title: string;
  location: string;
  email: string;
  phone: string;
  websiteLabel: string;
  websiteUrl: string;
  linkedinLabel: string;
  linkedinUrl: string;
  githubLabel: string;
  githubUrl: string;
  summary: string;
  education: ResumeEducation[];
  projects: ResumeProject[];
  certifications: ResumeCertificationLine[];
  skills: ResumeSkillCategory[];
};

/**
 * Single source of truth for both the native `/resume` page (website theme)
 * and the auto-generated `/resume.pdf` (classic 1-page A4 Merriweather layout).
 */
export const resumeData: ResumeData = {
  name: profileData.name,
  title: profileData.title,
  location: profileData.location,
  email: profileData.email,
  phone: '(+94) 77-519-3923',
  websiteLabel: 'himanm.com',
  websiteUrl: 'https://www.himanm.com',
  linkedinLabel: 'in/himanm',
  linkedinUrl: profileData.socials.linkedin,
  githubLabel: 'himanm',
  githubUrl: profileData.socials.github,
  summary:
    'DevOps / Cloud Engineer Intern candidate with hands-on experience in CI/CD automation, cloud infrastructure (AWS), Docker, and Infrastructure as Code (Terraform). Currently learning Kubernetes with practical exposure through personal projects. Background in Software Engineering with strong interest in cloud-native and DevOps practices.',
  education: [
    {
      degree: 'BSc (Hons) Software Engineering',
      school: 'Cardiff Metropolitan University, UK',
      honors: 'First Class',
      year: '2026',
    },
    {
      degree: 'Diploma in Computer Science & Software Engineering',
      school: 'Cardiff Metropolitan University, UK',
      honors: 'Merit',
      year: '2024',
    },
  ],
  projects: [
    {
      title: 'Kubernetes Orchestration & Service Mesh - DevOps Project',
      stack: 'AWS EKS, Istio, ArgoCD, Terraform',
      repository: 'https://github.com/HimanM/kubernetes-gitops-servicemesh-demo',
      caseStudySlug: 'eks-gitops-platform',
      bullets: [
        'Architected a production-grade **Kubernetes** cluster on **AWS EKS** using **Terraform** for Infrastructure-as-Code, reducing manual provisioning time by approximately 90%.',
        'Implemented **Istio Service Mesh** to manage microservices traffic, enabling **mTLS** encryption for zero-trust security and granular canary deployment strategies.',
        'Established a **GitOps** workflow using **ArgoCD** to automatically synchronize cluster state from **GitHub**, ensuring configuration consistency and eliminating drift.',
        'Integrated **Kiali** for observability, providing real-time visualization of service topology and network health metrics.',
      ],
    },
    {
      title: 'DevSecOps CI/CD Pipeline - DevOps Project',
      stack: 'GitHub Actions, OPA, Trivy, Checkov',
      repository: 'https://github.com/HimanM/devsecops-aws-pipeline-githubactions',
      caseStudySlug: 'devsecops-aws-pipeline',
      bullets: [
        'Designed a secure CI/CD pipeline integrating **Trivy** for container image scanning, automatically blocking builds with critical CVEs before deployment.',
        'Enforced infrastructure compliance using **Open Policy Agent (OPA)** and **Checkov**, preventing the deployment of insecure AWS resources (e.g., public S3 buckets) via policy-as-code.',
        'Implemented **secret scanning** in pre-commit hooks to prevent credential exposure, ensuring secure software supply chain practices.',
      ],
    },
    {
      title: 'Cloud Migration & Containerization - DevOps Project',
      stack: 'AWS ECS, Docker, Auto Scaling',
      repository: 'https://github.com/HimanM/eks-gitops-terraform-argocd-platform',
      caseStudySlug: 'dockerized-app-aws-guide',
      bullets: [
        'Refactored a legacy multi-tier web application into **Docker** containers, deploying to **AWS ECS Fargate** to achieve serverless scalability.',
        'Configured **Auto Scaling Groups** based on CPU/Memory utilization metrics to handle variable traffic loads while optimizing compute costs.',
        'Utilized **AWS CloudWatch** for centralized logging and monitoring, enabling proactive troubleshooting of application performance issues.',
      ],
    },
    {
      title: 'Infrastructure as Code with Terraform – AWS (DevOps Project)',
      stack: 'AWS CLI, Terraform',
      repository: 'https://github.com/HimanM/iac-config-mgmt-enterprise-demo',
      caseStudySlug: 'iac-config-management-demo',
      bullets: [
        'Created **Terraform** configurations to deploy basic AWS resources such as **EC2** and networking components.',
        'Followed modular and reusable **IaC** practices.',
        'Practiced least-privilege **IAM** concepts during infrastructure provisioning.',
      ],
    },
  ],
  certifications: [
    {
      items: [
        {
          label: 'GitHub Foundations',
          url: 'https://learn.microsoft.com/en-us/users/himanman/credentials/646b140d45887b94',
        },
      ],
      issuer: 'GitHub',
    },
    {
      items: [
        {
          label: 'Red Hat Certified System Administrator (RHCSA)',
          url: 'https://rhtapps.redhat.com/verify?certId=260-158-969',
        },
      ],
      issuer: 'Red Hat',
    },
    {
      items: [
        {
          label: 'AWS Cloud Practitioner',
          url: 'https://www.credly.com/badges/be613ca9-6433-4d27-b842-0a652a2c068b/public_url',
        },
        {
          label: 'AWS Solutions Architect Associate',
          url: 'https://www.credly.com/badges/10853947-1f04-4076-9f7c-253b997fa01b/public_url',
          separator: ' / ',
        },
      ],
      issuer: 'AWS',
    },
    {
      items: [
        {
          label: 'Terraform Associate',
          url: 'https://www.credly.com/badges/3ec3bde2-7e4c-4820-bbee-8acd1010b740/public_url',
        },
      ],
      issuer: 'HashiCorp',
    },
    {
      items: [
        {
          label: 'Associate Cloud Engineer',
          url: 'https://www.credly.com/badges/fd292228-01b9-476a-8edf-5a8eaae8a924/public_url',
        },
      ],
      issuer: 'Google',
    },
    {
      items: [
        {
          label: 'Azure Administrator Associate',
          url: 'https://learn.microsoft.com/en-us/users/himanmanduja-3121/credentials/c6c6fa5de9dddf86',
        },
      ],
      issuer: 'Microsoft',
    },
    {
      items: [
        {
          label: 'Introduction to Jenkins (LFS167)',
          url: 'https://www.credly.com/badges/39d9dec4-822c-414a-b6da-1b0d90ddf1bc/public_url',
        },
        {
          label: 'Introduction to Linux (LFS101)',
          url: 'https://www.credly.com/badges/68041bb9-5c02-478d-9f2d-f7c59a1cf6ea/public_url',
          separator: ' / ',
        },
      ],
      issuer: 'The Linux Foundation',
    },
    {
      items: [
        {
          label: '100 Days of Cloud (AWS)',
          url: 'https://engineer.kodekloud.com/certificate-verification/a2c87603-d0e2-4feb-9a37-ef6583e61334',
        },
        {
          label: '100 Days of DevOps',
          url: 'https://engineer.kodekloud.com/certificate-verification/177e2efa-bc0f-4094-8acf-0904176229d1',
          separator: ' / ',
        },
        {
          label: 'MLOps',
          url: 'https://engineer.kodekloud.com/certificate-verification/6ba02488-3603-4753-9096-d347b0c63372',
          separator: ' & ',
        },
      ],
      issuer: 'KodeKloud',
    },
  ],
  skills: [
    {
      category: 'Infrastructure & Cloud',
      items: ['AWS', 'GCP', 'Azure', 'Terraform (IaC)', 'Ansible', 'Linux (Bash)'],
    },
    {
      category: 'Container Orchestration (Intermediate)',
      items: ['Kubernetes (K8s)', 'Docker', 'Istio (Service Mesh)', 'ArgoCD (GitOps)', 'Helm'],
    },
    {
      category: 'DevOps & Security',
      items: ['GitHub Actions', 'Jenkins', 'OPA (Policy-as-Code)', 'Trivy', 'Checkov', 'SonarCloud'],
    },
    {
      category: 'Programming',
      items: ['Python', 'JavaScript (React, Node.js)', 'Java', 'SQL (PostgreSQL, MySQL)'],
    },
  ],
};
